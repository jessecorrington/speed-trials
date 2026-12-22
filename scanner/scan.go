// Package main inspects Go syntax without compiling or running the target.
package main

import (
	"crypto/sha256"
	"encoding/json"
	"flag"
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"go/types"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
)

type Lead struct {
	File                               string
	Line                               int
	Function, Rule, Topic, Test, Build string
}
type Report struct {
	Snapshot string `json:",omitempty"`
	Files    int
	Leads    []Lead
}
type Span struct{ from, to token.Pos }

func within(n ast.Node, loops []Span) bool {
	for _, p := range loops {
		if p.from < n.Pos() && n.End() <= p.to {
			return true
		}
	}
	return false
}
func id(n ast.Expr) string {
	if v, ok := n.(*ast.Ident); ok {
		return v.Name
	}
	return ""
}
func statements(body *ast.BlockStmt, visit func(ast.Node)) {
	ast.Inspect(body, func(n ast.Node) bool {
		if n == nil {
			return false
		}
		if _, closure := n.(*ast.FuncLit); closure {
			return false
		}
		visit(n)
		return true
	})
}

func inspectFile(name string, source []byte) ([]Lead, error) {
	files := token.NewFileSet()
	file, e := parser.ParseFile(files, name, source, parser.ParseComments)
	if e != nil {
		return nil, e
	}
	if ast.IsGenerated(file) {
		return nil, nil
	}
	constraint := ""
	for _, group := range file.Comments {
		if group.Pos() > file.Package {
			break
		}
		for _, c := range group.List {
			if strings.HasPrefix(c.Text, "//go:build ") {
				constraint = strings.TrimPrefix(c.Text, "//go:build ")
			}
		}
	}
	imports := map[string]string{}
	for _, imp := range file.Imports {
		v, err := strconv.Unquote(imp.Path.Value)
		if err != nil {
			continue
		}
		alias := filepath.Base(v)
		if imp.Name != nil {
			alias = imp.Name.Name
		}
		imports[alias] = v
	}
	// Use only declarations in this file. There is intentionally no importer.
	// External or missing types can produce errors, so only trust resolved arrays.
	info := &types.Info{
		Types: make(map[ast.Expr]types.TypeAndValue),
		Uses:  make(map[*ast.Ident]types.Object),
	}
	config := types.Config{Error: func(error) {}}
	_, _ = config.Check("scan", files, []*ast.File{file}, info)
	var leads []Lead
	for _, decl := range file.Decls {
		fn, ok := decl.(*ast.FuncDecl)
		if !ok || fn.Body == nil {
			continue
		}
		var loops []Span
		kinds := map[*ast.Object]string{}
		reserved := map[*ast.Object]bool{}
		seen := map[string]bool{}
		note := func(n ast.Node, rule, topic, test string) {
			if seen[rule] {
				return
			}
			seen[rule] = true
			leads = append(leads, Lead{name, files.PositionFor(n.Pos(), false).Line, fn.Name.Name, rule, topic, test, constraint})
		}
		statements(fn.Body, func(n ast.Node) {
			switch x := n.(type) {
			case *ast.ForStmt:
				loops = append(loops, Span{x.Body.Pos(), x.Body.End()})
			case *ast.RangeStmt:
				loops = append(loops, Span{x.Body.Pos(), x.Body.End()})
				if x.Value != nil && id(x.Value) != "_" {
					if typ := info.TypeOf(x.X); typ != nil {
						if a, ok := typ.Underlying().(*types.Array); ok && a.Len() > 0 {
							note(x, "array-range", "cpu_copy", "Check assembly for a fixed-array snapshot. Compare a slice or pointer only if mutation, aliases and iteration results stay equivalent.")
						}
					}
				}
			case *ast.ValueSpec:
				if len(x.Values) != 0 {
					return
				}
				kind := ""
				switch t := x.Type.(type) {
				case *ast.SelectorExpr:
					typ := imports[id(t.X)] + "." + t.Sel.Name
					if typ == "strings.Builder" || typ == "bytes.Buffer" {
						kind = "buffer"
					}
				case *ast.ArrayType:
					if t.Len == nil {
						kind = "slice"
					}
				case *ast.Ident:
					if t.Name == "string" {
						kind = "text"
					}
				}
				for _, a := range x.Names {
					if kind != "" && a.Obj != nil {
						kinds[a.Obj] = kind
					}
				}
			case *ast.CallExpr:
				if s, ok := x.Fun.(*ast.SelectorExpr); ok && s.Sel.Name == "Grow" {
					if v, ok := s.X.(*ast.Ident); ok {
						reserved[v.Obj] = true
					}
				}
			}
		})
		if len(loops) == 0 {
			continue
		}
		statements(fn.Body, func(n ast.Node) {
			if !within(n, loops) {
				return
			}
			switch x := n.(type) {
			case *ast.CallExpr:
				if name, ok := x.Fun.(*ast.Ident); ok {
					if builtin, ok := info.Uses[name].(*types.Builtin); ok {
						switch builtin.Name() {
						case "copy":
							if len(x.Args) == 2 {
								note(x, "copy-loop", "cpu_copy", "Count elements actually copied times element width. Check overlap, short destinations and ownership before writing directly to the result.")
							}
						case "append":
							if x.Ellipsis.IsValid() && len(x.Args) == 2 {
								note(x, "append-bulk", "cpu_copy", "Count appended bytes and any growth copies separately. Compare direct output. Check overlaps, reused capacity and retained buffers.")
							}
						}
					}
				}
				if s, ok := x.Fun.(*ast.SelectorExpr); ok {
					if alias, ok := s.X.(*ast.Ident); ok && alias.Obj == nil && s.Sel.Name == "Clone" &&
						len(x.Args) == 1 && slices.Contains([]string{"bytes", "strings", "slices"}, imports[alias.Name]) {
						note(x, "clone-loop", "cpu_copy", "Check whether each clone needs independent storage. Test callers retaining or mutating data, and watch for larger backing arrays kept alive.")
					}
					if imports[id(s.X)] == "fmt" && slices.Contains([]string{"Sprintf", "Fprintf", "Appendf", "Sprint"}, s.Sel.Name) {
						note(n, "format-loop", "copies", "Compare a typed append with general formatting. Check uncommon formats and errors.")
					}
					if v, ok := s.X.(*ast.Ident); ok && kinds[v.Obj] == "buffer" && !reserved[v.Obj] && strings.HasPrefix(s.Sel.Name, "Write") {
						note(n, "buffer-growth", "allocation", "Test a size hint. Count allocations for tiny, typical and expanding input.")
					}
				} else if id(x.Fun) == "append" && len(x.Args) > 0 {
					if a, ok := x.Args[0].(*ast.Ident); ok && kinds[a.Obj] == "slice" {
						note(n, "slice-growth", "allocation", "Check the size distribution before reserving capacity. Measure empty inputs and retained bytes.")
					}
				}
			case *ast.AssignStmt:
				if x.Tok == token.ADD_ASSIGN && len(x.Lhs) == 1 {
					if a, ok := x.Lhs[0].(*ast.Ident); ok && kinds[a.Obj] == "text" {
						note(n, "concat-loop", "algorithm", "Plot copies versus input length. Try building once and check tiny strings.")
					}
				}
			case *ast.GoStmt:
				note(n, "goroutine-loop", "queues", "Check the concurrency bound. Compare queue time, cancellation and throughput under bursts.")
			}
		})
	}
	return leads, nil
}

// Bind an optional report to the exact bytes read, even with uncommitted changes.
// Length prefixes distinguish path and content boundaries across files.
func scan(root string, fingerprint bool) (Report, error) {
	h := sha256.New()
	report := Report{Leads: []Lead{}}
	err := filepath.WalkDir(root, func(path string, d fs.DirEntry, e error) error {
		if e != nil {
			return e
		}
		base := d.Name()
		if d.IsDir() {
			if path != root && (strings.HasPrefix(base, ".") || base == "vendor" || base == "testdata" || base == "node_modules") {
				return fs.SkipDir
			}
			return nil
		}
		if !d.Type().IsRegular() || !strings.HasSuffix(base, ".go") || strings.HasSuffix(base, "_test.go") {
			return nil
		}
		rel, err := filepath.Rel(root, path)
		if err != nil {
			return err
		}
		if rel == "." {
			rel = base
		}
		src, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		if fingerprint {
			name := filepath.ToSlash(rel)
			fmt.Fprintf(h, "%d:%s%d:", len(name), name, len(src))
			h.Write(src)
		}
		rows, err := inspectFile(filepath.ToSlash(rel), src)
		if err != nil {
			return err
		}
		report.Files++
		report.Leads = append(report.Leads, rows...)
		return nil
	})
	if fingerprint && err == nil {
		report.Snapshot = fmt.Sprintf("%x", h.Sum(nil))
	}
	return report, err
}

func main() {
	machine := flag.Bool("json", false, "emit JSON with source locations and proposed experiments")
	fingerprint := flag.Bool("snapshot", false, "include the SHA-256 of ordered input names and bytes in JSON")
	flag.Parse()
	if flag.NArg() != 1 {
		fmt.Fprintln(os.Stderr, "usage: go run scan.go [-json] [-snapshot] DIRECTORY_OR_FILE")
		os.Exit(2)
	}
	result, err := scan(filepath.Clean(flag.Arg(0)), *fingerprint)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if *machine {
		enc := json.NewEncoder(os.Stdout)
		enc.SetIndent("", "  ")
		if err := enc.Encode(result); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		return
	}
	fmt.Printf("%d files parsed. %d ideas to investigate. No speedups measured.\n", result.Files, len(result.Leads))
	for _, lead := range result.Leads {
		if lead.Build != "" {
			fmt.Printf("Build condition: %s\n", lead.Build)
		}
		fmt.Printf("%s:%d  %s  [%s]\n  %s\n", lead.File, lead.Line, lead.Function, lead.Rule, lead.Test)
	}
}

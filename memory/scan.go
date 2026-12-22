// Package main reads Go syntax only. No target builds, imports, execution or profiling.
package main

import (
	"crypto/sha256"
	"encoding/json"
	"flag"
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"io/fs"
	"os"
	"path/filepath"
	"strconv"
	"strings"
)

const schema = "speed-trials/memory-scan-1"

type Lead struct {
	File                  string
	Line                  int
	Rule, Lesson, Inspect string
}
type Report struct {
	Snapshot string `json:",omitempty"`
	Schema   string
	Files    int
	Leads    []Lead
}

// These are syntax matches. Neither ownership nor type/alias identity is inferred.
func id(e ast.Expr) string {
	if i, ok := e.(*ast.Ident); ok {
		return i.Name
	}
	return ""
}
func zero(e ast.Expr) bool {
	v, ok := e.(*ast.BasicLit)
	if !ok || v.Kind != token.INT {
		return false
	}
	n, err := strconv.ParseUint(v.Value, 0, 64)
	return err == nil && n == 0
}

func inspect(name string, data []byte) ([]Lead, bool, error) {
	fset := token.NewFileSet()
	f, err := parser.ParseFile(fset, name, data, parser.ParseComments)
	if err != nil {
		return nil, false, err
	}
	if ast.IsGenerated(f) {
		return nil, false, nil
	}
	imports := map[string]string{}
	for _, s := range f.Imports {
		path, err := strconv.Unquote(s.Path.Value)
		if err != nil {
			return nil, false, err
		}
		alias := filepath.Base(path)
		if s.Name != nil {
			alias = s.Name.Name
		}
		if alias != "." && alias != "_" {
			imports[alias] = path
		}
	}
	var out []Lead
	add := func(n ast.Node, rule, lesson, detail string) {
		// Ignore //line directives in untrusted source. Use the physical line in this file.
		pos := fset.PositionFor(n.Pos(), false)
		out = append(out, Lead{name, pos.Line, rule, lesson, detail})
	}
	ast.Inspect(f, func(n ast.Node) bool {
		switch e := n.(type) {
		case *ast.ReturnStmt:
			for _, v := range e.Results {
				if s, ok := ast.Unparen(v).(*ast.SliceExpr); ok && (s.Low != nil || s.High != nil || s.Max != nil) {
					add(s, "return-view", "views", "Trace the returned range to its last owner. Compare distinct backing bytes with a copy. Preserve aliasing and mutation.")
				}
			}
		case *ast.AssignStmt:
			for i, v := range e.Rhs {
				if i >= len(e.Lhs) {
					break
				}
				s, ok := ast.Unparen(v).(*ast.SliceExpr)
				if !ok {
					continue
				}
				if zero(s.High) && (s.Low == nil || zero(s.Low)) {
					add(s, "reset-length", "slots", "Check capacity after reset. If elements contain pointers, inspect stale slots and the next partial overwrite. Respect active readers.")
				} else if s.Low != nil || s.High != nil || s.Max != nil {
					switch ast.Unparen(e.Lhs[i]).(type) {
					case *ast.SelectorExpr, *ast.IndexExpr:
						add(s, "store-view", "views", "Follow the stored view through the container lifetime. A short view can keep a large allocation reachable. Check other owners.")
					}
				}
			}
		case *ast.CallExpr:
			switch callee := ast.Unparen(e.Fun).(type) {
			case *ast.Ident:
				if callee.Obj != nil {
					break
				}
				switch callee.Name {
				case "make":
					if len(e.Args) < 2 {
						break
					}
					switch typ := ast.Unparen(e.Args[0]).(type) {
					case *ast.ChanType:
						if !zero(e.Args[1]) {
							add(e, "channel-capacity", "pressure", "Estimate slot bytes plus live payloads, including senders blocked before admission. Check cancellation and fairness.")
						}
					case *ast.ArrayType:
						if typ.Len == nil && len(e.Args) == 3 {
							add(e, "slice-reserve", "reserve", "Compare capacity with the actual length distribution. Check growth overlap and whether an input-controlled hint can overreserve.")
						}
					case *ast.MapType:
						add(e, "map-hint", "buckets", "Compare map occupancy after the build and after deletion. Track bucket memory on this runtime and look for rehash peaks.")
					}
				case "append":
					// append(keys, buf[:n]) saves a view. append(dst, buf[:n]...)
					// copies the elements. Distinguish the two at the syntax level.
					if !e.Ellipsis.IsValid() && len(e.Args) >= 2 {
						for _, arg := range e.Args[1:] {
							if s, ok := ast.Unparen(arg).(*ast.SliceExpr); ok && (s.Low != nil || s.High != nil || s.Max != nil) {
								add(s, "append-view", "views", "An appended range can share its source. Trace the destination slice and deduplicate backing buffers before comparing an owned copy.")
							}
						}
					}
					if len(e.Args) == 2 && e.Ellipsis.IsValid() {
						a, first := ast.Unparen(e.Args[0]).(*ast.SliceExpr)
						b, last := ast.Unparen(e.Args[1]).(*ast.SliceExpr)
						if first && last && a.High != nil && b.Low != nil && id(a.X) != "" && id(a.X) == id(b.X) {
							add(e, "splice-tail", "slots", "If this removes elements, inspect pointer slots past the new length. Verify the removed range, shared views and existing clears first.")
						}
					}
				}
			case *ast.SelectorExpr:
				imp := ""
				if recv, ok := callee.X.(*ast.Ident); ok && recv.Obj == nil {
					imp = imports[recv.Name]
				}
				method := callee.Sel.Name
				switch {
				case imp == "io" && method == "ReadAll" || imp == "os" && method == "ReadFile" || imp == "io/ioutil" && (method == "ReadAll" || method == "ReadFile"):
					add(e, "whole-input", "stream", "Trace the entire materialized input and overlapping output. Test a slow sink, input limits, partial reads and late errors.")
				case method == "Put" && len(e.Args) == 1 && imp == "":
					add(e, "possible-pool", "pool_cap", "Confirm the receiver really is a pool. Check idle capacity after unusually large returns, actual pool bounds and next-burst churn.")
				case method == "Reset" && len(e.Args) == 0 && imp == "":
					add(e, "possible-reuse", "trim", "Confirm Reset keeps backing storage. Compare long idle intervals with short reuse intervals, including all aliases.")
				}
			}
		case *ast.GoStmt:
			add(e, "concurrent-work", "workers", "Find the admission bound and live private bytes per goroutine, including captured data and queued work. Verify progress under cancellation.")
		}
		return true
	})
	return out, true, nil
}

// Bind an optional report to the exact bytes read, even with uncommitted changes.
// Length prefixes distinguish path and content boundaries across files.
func scan(root string, fingerprint bool) (Report, error) {
	h := sha256.New()
	report := Report{Schema: schema, Leads: []Lead{}}
	info, err := os.Lstat(root)
	if err != nil {
		return report, err
	}
	if info.Mode()&os.ModeSymlink != 0 {
		return report, fmt.Errorf("give a real file or directory, not a symlink")
	}
	err = filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		base := d.Name()
		if d.IsDir() {
			if path != root && (strings.HasPrefix(base, ".") || base == "vendor" || base == "node_modules" || base == "testdata") {
				return fs.SkipDir
			}
			return nil
		}
		if !d.Type().IsRegular() || strings.HasPrefix(base, ".") || !strings.HasSuffix(base, ".go") || strings.HasSuffix(base, "_test.go") {
			return nil
		}
		rel, err := filepath.Rel(root, path)
		if err != nil {
			return err
		}
		if rel == "." {
			rel = base
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		if fingerprint {
			name := filepath.ToSlash(rel)
			fmt.Fprintf(h, "%d:%s%d:", len(name), name, len(data))
			h.Write(data)
		}
		leads, parsed, err := inspect(filepath.ToSlash(rel), data)
		if err != nil {
			return err
		}
		if parsed {
			report.Files++
		}
		report.Leads = append(report.Leads, leads...)
		return nil
	})
	if fingerprint && err == nil {
		report.Snapshot = fmt.Sprintf("%x", h.Sum(nil))
	}
	return report, err
}
func main() {
	machine := flag.Bool("json", false, "emit source locations and review questions")
	fingerprint := flag.Bool("snapshot", false, "include the SHA-256 of ordered input names and bytes in JSON")
	flag.Parse()
	if flag.NArg() != 1 {
		fmt.Fprintln(os.Stderr, "usage: go run scan.go [-json] [-snapshot] DIRECTORY_OR_FILE")
		os.Exit(2)
	}
	r, err := scan(filepath.Clean(flag.Arg(0)), *fingerprint)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if *machine {
		enc := json.NewEncoder(os.Stdout)
		enc.SetIndent("", "  ")
		if err := enc.Encode(r); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		return
	}
	fmt.Printf("%d Go files inspected. %d questions to investigate. No memory measurements.\n", r.Files, len(r.Leads))
	for _, l := range r.Leads {
		fmt.Printf("%q:%d  [%s]  %s\n  %s\n", l.File, l.Line, l.Rule, l.Lesson, l.Inspect)
	}
}

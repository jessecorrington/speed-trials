# What a 96-byte copy protects

This small example adapts a question from [chi’s router](https://github.com/go-chi/chi/blob/7a71d40988a63728d8a700c0667325ed29fd3933/tree.go#L414) to an original callback API. No chi checkout is required. It demonstrates one reason to check a caller’s contract before changing a loop. The mutation below is a constructed counterexample, with no claim about chi allowing route changes during lookup.

## Check behavior

With Go installed, run from this folder. The example asserts its output. There is no timing loop, network dependency or third-party module.

~~~sh
go test -v copy.go copy_test.go
~~~

With stable slice headers both functions visit the same nonempty entries in order for all 16 tested arrangements. In the example, the first callback **replaces** the next slice. The array loop visits A then B. The slice loop sees the new header and visits A then C. If we instead overwrite the byte B in place both see C. A snapshot of headers shares its payload. The tests are single-threaded.

## Check the compiler output

These are the two targets built with Go 1.27.0 on one Apple M4 Pro Mac. The tests ran on macOS. The Linux assembly is a cross-compilation. No Linux hardware was involved. With a POSIX shell, compare the output of these commands with [ARM64](darwin_arm64.txt) and [x86-64](linux_amd64.txt). The text extracts omit absolute paths, machine-code bytes, addresses, compiler metadata and package prefixes.

~~~sh
go version
GOOS=darwin GOARCH=arm64 go tool compile -S -o arm.o copy.go
GOOS=linux GOARCH=amd64 go tool compile -S -o amd.o copy.go
~~~

In `Snapshot` at line 10, look for the address of a stack temporary and three pairs of `FLDPQ` and `FSTPQ` on arm64, or six pairs of `MOVUPS` on amd64. The copy spans 96 bytes in each build. Compare `View` at line 18. The data-path instructions can change with optimization, compiler and target. A stack frame shrinking alone is insufficient evidence. Cache traffic, allocation rates and application time need their own measurements.

The [Go range rules](https://go.dev/ref/spec#For_statements) and [Go slice internals](https://go.dev/blog/slices-intro) explain the behavior. [Go Critic](https://github.com/go-critic/go-critic/blob/master/checkers/rangeExprCopy_checker.go) can also flag this pattern with its array threshold lowered. That check defaults to 512 bytes at the time of writing. Speed Trials flags a possible copy without applying a size threshold. Both require review.

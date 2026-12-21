/* Only the upstream suites that need no network. */
#define main unused_hiredis_main
#include "test.c"
#undef main
int main(void) {
    test_allocator_injection();
    test_format_commands();
    test_reply_reader();
    test_free_null();
    printf("upstream cases=%d failures=%d skipped=%d\n",tests,fails,skips);
    return fails!=0;
}

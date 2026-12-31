/* Compare the bounded buffer API to a simple contiguous reference. */
#include <event2/buffer.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

extern size_t observed_span;
#define REQUIRE(v) do { if (!(v)) { fprintf(stderr, "check failed at line %d\n", __LINE__); exit(1); } } while (0)

static void compare(size_t stride)
{
    const char text[] = "aabbababa\x00\xff" "abcba";
    const size_t n = sizeof(text)-1;
    struct evbuffer *buf = evbuffer_new();
    REQUIRE(buf);
    for (size_t i=0; i<n; i+=stride) {
        size_t len = stride < n-i ? stride : n-i;
        REQUIRE(evbuffer_add_reference(buf, text+i, len, NULL, NULL) == 0);
    }
    for (size_t lo=0; lo<=n; ++lo) {
        for (size_t hi=lo; hi<=n; ++hi) {
            struct evbuffer_ptr start, end;
            REQUIRE(!evbuffer_ptr_set(buf, &start, lo, EVBUFFER_PTR_SET));
            REQUIRE(!evbuffer_ptr_set(buf, &end, hi, EVBUFFER_PTR_SET));
            for (size_t off=0; off<n; ++off) {
                for (size_t len=1; len<=4 && off+len<=n; ++len) {
                    ev_ssize_t want = -1;
                    for (size_t i=lo; i+len<=hi; ++i) {
                        if (memcmp(text+i, text+off, len) == 0) {
                            want = (ev_ssize_t)i;
                            break;
                        }
                    }
                    struct evbuffer_ptr p = evbuffer_search_range(buf, text+off, len, &start, &end);
                    REQUIRE(p.pos == want);
                }
            }
        }
    }
    evbuffer_free(buf);
}

static void count(struct evbuffer *buf, const char *name, size_t limit, int bounded)
{
    struct evbuffer_ptr end;
    REQUIRE(!evbuffer_ptr_set(buf, &end, limit, EVBUFFER_PTR_SET));
    observed_span = 0;
    REQUIRE(evbuffer_search_range(buf, "END", 3, NULL, bounded ? &end : NULL).pos == -1);
    printf("OBS|%s|bytes passed to memchr|%zu\n", name, observed_span);
}

int main(void)
{
    static const char data[65536] = {0};
    struct evbuffer *buf = evbuffer_new();
    REQUIRE(buf && !evbuffer_add_reference(buf, data, sizeof(data), NULL, NULL));
    count(buf, "64 byte window", 64, 1);
    count(buf, "Unbounded miss", sizeof(data), 0);
    count(buf, "Too short to match", 2, 1);
    count(buf, "Full window", sizeof(data), 1);
    evbuffer_free(buf);
    compare(1);
    compare(4);
    compare(16);
    return 0;
}

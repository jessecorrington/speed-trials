/* Count requested sizes separately from timing. The prefix used solely in
 * accounting passes is excluded. Realloc counts its whole new request. */
#ifndef TRACKING_H
#define TRACKING_H
#include <string.h>
#include <stdlib.h>
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
#include "alloc.h"
#define CHECK(x) do { if (!(x)) {fprintf(stderr,"failed %s at %s:%d\n",#x,__FILE__,__LINE__);abort();} } while(0)
typedef union Prefix { size_t bytes; max_align_t alignment; } Prefix;
static size_t live, peak, requested, calls, resizes, fail_at;
static void reset_tracking(size_t failure) {
    calls = requested = resizes = 0; peak = live; fail_at = failure;
}
static void add_size(size_t bytes) {
    live += bytes; requested += bytes;
    if (live>peak) peak=live;
}
static void *count_malloc(size_t n) {
    if (++calls == fail_at || n > SIZE_MAX - sizeof(Prefix)) return NULL;
    Prefix *p = malloc(sizeof(Prefix)+n);
    if (p) { p->bytes=n; add_size(n); return p+1; }
    return NULL;
}
static void *count_calloc(size_t m, size_t n) {
    if (n && m > SIZE_MAX/n) return NULL;
    void *ptr=count_malloc(m*n);
    if (ptr) memset(ptr,0,m*n);
    return ptr;
}
static void count_free(void *ptr) {
    if (!ptr) return;
    Prefix *p=(Prefix *)ptr-1;
    CHECK(live >= p->bytes); live -= p->bytes; free(p);
}
static void *count_realloc(void *ptr, size_t n) {
    resizes++;
    if (!ptr) return count_malloc(n);
    if (++calls == fail_at || n > SIZE_MAX - sizeof(Prefix)) return NULL;
    Prefix *p=(Prefix *)ptr-1;
    size_t old=p->bytes;
    Prefix *q=realloc(p,sizeof(Prefix)+n);
    if (!q) return NULL;
    CHECK(live >= old); live-=old; q->bytes=n; add_size(n);
    return q+1;
}
static char *count_strdup(const char *s) {
    size_t n=strlen(s)+1;
    char *p=count_malloc(n);
    if (p) memcpy(p,s,n);
    return p;
}
static void track_allocations(void) {
    hiredisAllocFuncs hooks={count_malloc,count_calloc,count_realloc,count_strdup,count_free};
    hiredisSetAllocators(&hooks);
}
#endif

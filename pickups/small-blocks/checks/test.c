#include <stdint.h>
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#ifdef __APPLE__
#include <malloc/malloc.h>
#define usable(p) malloc_size(p)
#elif defined(__GLIBC__)
#include <malloc.h>
#define usable(p) malloc_usable_size(p)
#else
#error These checks need Apple malloc or glibc
#endif

static int fail, attempts;
static void *resize(void *old, size_t n) {
    ++attempts;
    return fail ? NULL : realloc(old,n);
}
#ifndef NO_RESIZE
#define QOI_REALLOC(ptr,sz) resize(ptr,sz)
#endif
#define QOI_IMPLEMENTATION
#include "qoi.h"

static void test(FILE *log,const char *name,int noise,int failure) {
    unsigned char data[64*64*4];
    uint32_t r=77;
    for (size_t i=0;i<sizeof(data);i++) {
        r=r*1664525u+1013904223u;
        data[i]=noise?(r>>24):255;
    }
    qoi_desc image={64,64,4,QOI_SRGB}, decoded;
    int size;
    attempts=0; fail=failure;
    void *bytes=qoi_encode(data,&image,&size);
    assert(bytes && size>0 && usable(bytes)>=(size_t)size);
    void *back=qoi_decode(bytes,size,&decoded,4);
    assert(back && decoded.width==64 && decoded.height==64 && decoded.channels==4);
    assert(!memcmp(data,back,sizeof(data)));
    assert(fwrite(bytes,1,size,log)==(size_t)size);
    assert(attempts<=1 && (!noise || attempts==0));
#ifdef NO_RESIZE
    assert(!attempts);
#else
    printf("OBS|%s|allocator usable bytes|%zu\n",name,usable(bytes));
    printf("OBS|%s payload|encoded bytes|%d\n",name,size);
    printf("OBS|%s attempts|resize requests|%d\n",name,attempts);
#endif
    free(back);
    free(bytes);
}
int main(void) {
    FILE *log=fopen("results.bin","wb");
    assert(log);
    test(log,"Solid",0,0);
    test(log,"Noise",1,0);
    test(log,"Resize failure",0,1);
    assert(!fclose(log));
}

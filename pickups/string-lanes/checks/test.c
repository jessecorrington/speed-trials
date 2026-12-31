#ifndef _DEFAULT_SOURCE
#define _DEFAULT_SOURCE
#endif
#include <stdio.h>
#include <assert.h>
#include <sys/mman.h>
#include <unistd.h>
static size_t trial_scalar, trial_vector;
#include "cJSON.c"

static void check(char *s, size_t n, const char *expected, FILE *log, const char *label) {
    const char *end = NULL;
    trial_scalar = trial_vector = 0;
    cJSON *parsed = cJSON_ParseWithLengthOpts(s, n, &end, 0);
    assert(end >= s && end <= s + n);
    size_t consumed = (size_t)(end-s);
    assert(fwrite(&consumed, sizeof(consumed), 1, log)==1);
    if (expected) {
        assert(parsed && cJSON_IsString(parsed) && strcmp(parsed->valuestring,expected)==0);
        assert(consumed == n);
        fputs(parsed->valuestring,log);
        cJSON_Delete(parsed);
    } else {
        assert(!parsed);
    }
#ifdef CJSON_NO_NEON
    assert(!trial_vector);
#else
    if (label) {
        printf("OBS|%s|scalar prefix iterations|%zu\n", label, trial_scalar);
        printf("OBS|%s vector|bytes skipped in NEON blocks|%zu\n", label, trial_vector);
    }
#endif
}

int main(void) {
    size_t size = (size_t)sysconf(_SC_PAGESIZE);
    char *mem = mmap(NULL,size*2,PROT_READ|PROT_WRITE,MAP_PRIVATE|MAP_ANON,-1,0);
    assert(mem!=MAP_FAILED && size>=4096);
    assert(mprotect(mem+size,size,PROT_NONE)==0);
    FILE *log = fopen("results.bin","wb");
    assert(log);
    char want[520];
    for(int i=0; i<=64; i++) {
        int len=(i==64)?512:i;
        memset(want,'a',len); want[len]=0;
        char *p=mem+size-len-2;
        p[0]='"';memcpy(p+1,want,len);p[len+1]='"';
        check(p,len+2,want,log,len==512?"Long":len==7?"Short":len==33?"Tail":NULL);
        check(p,len+1,NULL,log,NULL);
        p[len+1]='\\';
        check(p,len+2,NULL,log,NULL);
    }
    for(int i=0;i<32;i++) {
        char *p=mem+size-68;
        memset(p,'k',68);
        p[0]='"';p[67]='"';p[1+i]='\\';p[2+i]='"';
        memset(want,'k',65);want[i]='"';want[65]=0;
        check(p,68,want,log,i==0?"Early escape":NULL);
    }
    char escaped[]="\"abc\\uD834\\uDD1E\\t\"";
    check(escaped,sizeof(escaped)-1,"abc\xf0\x9d\x84\x9e\t",log,NULL);
    assert(munmap(mem,size*2)==0);
    assert(fclose(log)==0);
}

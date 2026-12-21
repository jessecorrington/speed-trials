/* Exercise only public command formatters. Count allocation requests and inject
 * failures in isolated runs so no tracking callbacks run in the timed loop. */
#include "hiredis.h"
#include "tracking.h"
#include <inttypes.h>
#include <limits.h>
#include <time.h>

static char key[] = "session:foo";
static char value[65537];
static const char *names[] = {
    "ping", "get", "set16", "set1k", "set64k", "eight", "nine",
    "joined", "printf", "percent", "empty", "argv_get", "argv_set"
};
#define CASES (sizeof(names)/sizeof(names[0]))

static long long format(char **out, size_t which) {
    const char *argv[] = {which == 11 ? "GET" : "SET", key, value};
    const size_t lens[] = {3, sizeof(key)-1, 16};
    switch (which) {
        case 0: return redisFormatCommand(out,"PING");
        case 1: return redisFormatCommand(out,"GET %s",key);
        case 2: return redisFormatCommand(out,"SET %s %b",key,value,(size_t)16);
        case 3: return redisFormatCommand(out,"SET %s %b",key,value,(size_t)1024);
        case 4: return redisFormatCommand(out,"SET %s %b",key,value,(size_t)65536);
        case 5: return redisFormatCommand(out,"MGET %s b c d e f %s",key,"g");
        case 6: return redisFormatCommand(out,"MGET %s b c d e f g %s",key,"h");
        case 7: return redisFormatCommand(out,"GET user:%s",key);
        case 8: return redisFormatCommand(out,"SET %s %b EX %08d",key,value,(size_t)16,42);
        case 9: return redisFormatCommand(out,"GET 100%%");
        case 10: return redisFormatCommand(out,"  SET  %s  %b  ","",(char *)NULL,(size_t)0);
        case 11: return redisFormatCommandArgv(out,2,argv,lens);
        case 12: return redisFormatCommandArgv(out,3,argv,lens);
        default: abort();
    }
}

static void counts(void) {
    unsigned failures=0;
    track_allocations();
    puts("case,wire_bytes,calls,of_which_realloc,requested_bytes,peak_requested_live");
    for (size_t i=0;i<CASES;i++) {
        reset_tracking(0);
        char *cmd=NULL;
        long long n=format(&cmd,i);
        CHECK(n>0 && cmd && cmd[n]==0);
        size_t total=calls;
        printf("%s,%lld,%zu,%zu,%zu,%zu\n",names[i],n,calls,resizes,requested,peak);
        redisFreeCommand(cmd);
        CHECK(live==0);
        for(size_t k=1;k<=total;k++) {
            cmd=NULL;
            reset_tracking(k);
            CHECK(format(&cmd,i)==-1 && cmd==NULL && live==0);
            failures++;
        }
    }
    fprintf(stderr,"all %u individual allocation failure points passed\n",failures);
    hiredisResetAllocators();
}

/* Length framing makes this a byte-for-byte comparison, including embedded
 * and final NULs. No variadic argument is read with a mismatched type. */
static void emit(char *cmd, int n) {
    CHECK(n>=0 && cmd && !cmd[n]);
    printf("%d:",n);
    CHECK(fwrite(cmd,1,(size_t)n+1,stdout)==(size_t)n+1);
    redisFreeCommand(cmd);
}

static void corpus(void) {
    for (int j=0;j<10000;j++) {
        char k[48],fmt[160];
        size_t n=(j*173u)%261;
        snprintf(k,sizeof k,"key %d%%",j);
        snprintf(fmt,sizeof fmt,"%*sSET%*s%%s%*s%%b%*s",j%9,"",1+j%4,"",1+j%13,"",j%5,"");
        char *cmd=NULL,*arg=(j%7 ? k : "");
        int len=redisFormatCommand(&cmd,fmt,arg,value,n);
        emit(cmd,len);
        const char *mixed[]={"GET x%s","GET x%s.%b","SET %s %b %%","SET %s %b %04d",
            "SET %s %b a b c d e f","SET %s %b abc%","SET %s %b %i","%s\tARG %b",
            "SET %s %b a b c d e","SET %s %b a b c d e f %u","SET %s %b %%"};
        cmd=NULL;
        const size_t c=(size_t)j%(sizeof mixed/sizeof *mixed);
        if (c==9) len=redisFormatCommand(&cmd,mixed[c],arg,value,n,(unsigned int)j);
        else len=redisFormatCommand(&cmd,mixed[c],arg,value,n,j);
        emit(cmd,len);
    }
    for (size_t i=0;i<CASES;i++) {
        char *cmd=NULL;
        int n=(int)format(&cmd,i);
        emit(cmd,n);
    }
    char *cmd=NULL;
    int n=redisFormatCommand(&cmd,"");
    emit(cmd,n);
    n=redisFormatCommand(&cmd,"    ");
    emit(cmd,n);
    n=redisFormatCommand(&cmd,"ECHO %");
    emit(cmd,n);
    n=redisFormatCommand(&cmd,"%s %s %s %s %s %s %s %s %s",
                         "1","2","3","4","5","6","7","8","9");
    emit(cmd,n);
    n=redisFormatCommand(&cmd,"%b %b %b %b %b %b %b %b",
                         value,(size_t)0,value,(size_t)1,value,(size_t)9,value,(size_t)10,
                         value,(size_t)99,value,(size_t)100,value,(size_t)999,value,(size_t)1000);
    emit(cmd,n);
    cmd=NULL;
    CHECK(redisFormatCommand(&cmd,"SET %s %q","foo")==-1 && !cmd);
    CHECK(redisFormatCommand(NULL,"PING")==-1);
    fprintf(stderr,"20018 commands plus error cases passed\n");
}

#ifdef CHECK_LIMITS
/* No payload may be accessed here. The candidate rejects impossible wire
 * lengths before allocation. The allocator also refuses the first request. */
static void limits(void) {
    track_allocations();
    char *cmd=NULL;
    const size_t sizes[] = {INT_MAX, (size_t)INT_MAX+1, SIZE_MAX};
    for (size_t i=0;i<sizeof sizes/sizeof *sizes;i++) {
        reset_tracking(1);
        CHECK(redisFormatCommand(&cmd,"SET %s %b",key,value,sizes[i])==-1);
        CHECK(!cmd && !calls && !live);
    }
    reset_tracking(1);
    CHECK(redisFormatCommand(&cmd,"%b %b",value,(size_t)INT_MAX/2,
                            value,(size_t)INT_MAX/2)==-1 && !cmd && !calls && !live);
    hiredisResetAllocators();
    fprintf(stderr,"4 encoded length checks passed\n");
}
#endif

static uint64_t cpu(void) {
    struct timespec t;
    CHECK(clock_gettime(CLOCK_PROCESS_CPUTIME_ID,&t)==0);
    return (uint64_t)t.tv_sec*1000000000+t.tv_nsec;
}
static uint64_t run(size_t i, int iters) {
    uint64_t sum=0;
    for (int k=0;k<iters;k++) {
        char *cmd=NULL;
        long long n=format(&cmd,i);
        CHECK(n>0 && cmd && !cmd[n]);
        sum+=n+(unsigned char)cmd[n/2];
        redisFreeCommand(cmd);
    }
    return sum;
}
int main(int argc, char **argv) {
    for (size_t i=0;i<sizeof value;i++) value[i]=(char)(i*83);
    CHECK(argc==2);
    if (!strcmp(argv[1],"counts")) {
        counts();
#ifdef CHECK_LIMITS
        limits();
#endif
    } else if (!strcmp(argv[1],"wire")) corpus();
    else {
        CHECK(!strcmp(argv[1],"time"));
        for (size_t i=0;i<CASES;i++) {
            int iters=i==4 ? 10000 : (i==6 || i==8 ? 70000 : 180000);
            run(i,1000);
            uint64_t start=cpu(),sum=run(i,iters);
            uint64_t duration=cpu()-start;
            printf("%s,%d,%.3f,%" PRIu64 "\n",names[i],iters,(double)duration/iters,sum);
        }
    }
    return 0;
}

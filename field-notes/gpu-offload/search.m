#define ACCELERATE_NEW_LAPACK
#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
#import <MetalPerformanceShaders/MetalPerformanceShaders.h>
#import <Accelerate/Accelerate.h>
#include <inttypes.h>
#include <time.h>
#include <string.h>

#ifndef WIDTH
#define WIDTH 128
#endif
_Static_assert(WIDTH==128 || WIDTH==768,"Choose a measured size");
enum {ROWS=32768, D=WIDTH, MAXB=256, QUERIES=1024, STRIDE=4};
enum {STOCK, REPEAT, PAR, PAR_AGAIN, GPU, COPY, PATHS};
static const char *label[PATHS]={"cpu","cpu_again","parallel","parallel_again","metal","metal_copy"};
static const unsigned sizes[]={1,8,32,64,128,256};
static const unsigned iterations[]={32,20,12,10,6,4};
enum {CASES=sizeof(sizes)/sizeof(sizes[0])};
static uint32_t next(uint32_t *s){
    uint32_t x=*s;
    x^=x<<13;x^=x>>17;x^=x<<5;
    return *s=x;
}
static void shuffle(int *items,unsigned n,uint32_t *s){
    for (unsigned i=n-1;i>0;i--){
        unsigned j=next(s)%(i+1);
        int v=items[i];items[i]=items[j];items[j]=v;
    }
}
static uint64_t ns(void){return clock_gettime_nsec_np(CLOCK_UPTIME_RAW);}
static void fail(const char *msg){fprintf(stderr,"error: %s\n",msg);exit(2);}
static void *storage(size_t bytes){
    void *ptr=NULL;
    if(posix_memalign(&ptr,128,bytes))fail("allocation");
    return ptr;
}
static void inputs(float *p, size_t count, uint32_t *state){
    for(size_t i=0;i<count;i++)p[i]=(float)((int)(next(state)%31)-15);
}
static float dot(const float *a,const float *b){
    // Inputs are integer-valued floats. Every partial sum fits exactly in FP32.
    int val=0;
    for(int k=0;k<D;k++)val+=(int)a[k]*(int)b[k];
    return (float)val;
}
static float reference(const float *base,const float *q){
    float best=-INFINITY;
    for(int i=0;i<ROWS;i++)best=fmaxf(best,dot(base+i*D,q));
    return best;
}
static void blas(const float *base,const float *q,int b,float *scratch,float *values,uint32_t *indices,int parallel){
    if(b==1)cblas_sgemv(CblasRowMajor,CblasNoTrans,ROWS,D,1,base,D,q,1,0,scratch,1);
    else cblas_sgemm(CblasRowMajor,CblasNoTrans,CblasTrans,b,ROWS,D,1,q,D,base,D,0,scratch,ROWS);
    if(parallel && b>=8){
        dispatch_apply(8,DISPATCH_APPLY_AUTO,^(size_t part) {
            for(int j=(int)part*b/8;j<((int)part+1)*b/8;j++){
                vDSP_Length index;
                vDSP_maxvi(scratch+j*ROWS,1,values+j,&index,ROWS);
                indices[j]=(uint32_t)index;
            }
        });
        return;
    }
    for(int j=0;j<b;j++){
        vDSP_Length index;
        vDSP_maxvi(scratch+j*ROWS,1,values+j,&index,ROWS);
        indices[j]=(uint32_t)index;
    }
}
static MPSMatrix *matrix(id<MTLBuffer> buf,int rows,int cols,int step,MPSDataType tp) {
    return [[MPSMatrix alloc] initWithBuffer:buf descriptor:
        [MPSMatrixDescriptor matrixDescriptorWithRows:rows columns:cols rowBytes:step*4 dataType:tp]];
}

@interface Engine:NSObject
@property id<MTLCommandQueue> queue;
@property MPSMatrix *db,*staged,*q,*score,*val,*idx;
@property MPSMatrixMultiplication *gemm;
@property MPSMatrixFindTopK *top;
@end
@implementation Engine
@end

static Engine *makeEngine(id<MTLDevice> dev,id<MTLCommandQueue> queue,int b,
        MPSMatrix *db,MPSMatrix *staged,id<MTLBuffer> qs,id<MTLBuffer> scratch,
        id<MTLBuffer> vals,id<MTLBuffer> ids){
    Engine *e=[Engine new];
    e.queue=queue;e.db=db;e.staged=staged;
    e.q=matrix(qs,b,D,D,MPSDataTypeFloat32);
    e.score=matrix(scratch,b,ROWS,ROWS,MPSDataTypeFloat32);
    e.val=matrix(vals,b,1,STRIDE,MPSDataTypeFloat32);
    e.idx=matrix(ids,b,1,STRIDE,MPSDataTypeUInt32);
    e.gemm=[[MPSMatrixMultiplication alloc] initWithDevice:dev transposeLeft:NO transposeRight:YES
        resultRows:b resultColumns:ROWS interiorColumns:D alpha:1 beta:0];
    e.top=[[MPSMatrixFindTopK alloc] initWithDevice:dev numberOfTopKValues:1];
    if(!e.top||!e.gemm)fail("MPS creation");
    return e;
}
static uint64_t metal(Engine *e,const float *base,const float *q,int b,float *values,uint32_t *indices,int copy){
    @autoreleasepool{
        if(copy)memcpy(e.staged.data.contents,base,ROWS*D*sizeof(float));
        memcpy(e.q.data.contents,q,(size_t)b*D*sizeof(float));
        id<MTLCommandBuffer> cmd=[e.queue commandBuffer];
        [e.gemm encodeToCommandBuffer:cmd leftMatrix:e.q rightMatrix:copy?e.staged:e.db resultMatrix:e.score];
        [e.top encodeToCommandBuffer:cmd inputMatrix:e.score resultIndexMatrix:e.idx resultValueMatrix:e.val];
        [cmd commit];
        [cmd waitUntilCompleted];
        if(cmd.status!=MTLCommandBufferStatusCompleted){
            fprintf(stderr,"Metal error: %s\n",cmd.error.description.UTF8String);
            fail("failed command");
        }
        const float *v=e.val.data.contents;
        const uint32_t *j=e.idx.data.contents;
        for(int i=0;i<b;i++){values[i]=v[STRIDE*i];indices[i]=j[STRIDE*i];}
        return (uint64_t)((cmd.GPUEndTime-cmd.GPUStartTime)*1e9);
    }
}
static void check(const float *base,const float *q,int b,const float *values,const uint32_t *ids,const float *best){
    for(int i=0;i<b;i++){
        if(ids[i]>=ROWS||values[i]!=best[i]||dot(q+i*D,base+ids[i]*D)!=best[i]){
            fprintf(stderr,"bad result b=%d i=%d id=%u score=%g want=%g\n",b,i,ids[i],values[i],best[i]);
            fail("top-1 mismatch");
        }
    }
}
static id<MTLBuffer> buffer(id<MTLDevice> dev,size_t bytes){
    id<MTLBuffer> buf=[dev newBufferWithLength:bytes options:MTLResourceStorageModeShared];
    if(!buf)fail("Metal buffer");
    return buf;
}
int main(int argc,char **argv){@autoreleasepool{
    if(argc<2||argc>3)fail("usage: search seed [smoke]");
    unsigned seed=(unsigned)strtoul(argv[1],NULL,10);
    if(!seed)fail("positive seed required");
    int smoke=argc==3;
    uint32_t gen=seed,plan=seed^0xadc18539u;
    id<MTLDevice> dev=MTLCreateSystemDefaultDevice();
    if(!dev||!MPSSupportsMTLDevice(dev)||!dev.hasUnifiedMemory)fail("requires unified memory Metal and MPS");
    id<MTLCommandQueue> queue=[dev newCommandQueue];
    if(!queue)fail("queue");
    fprintf(stderr,"device=%s unified=1 seed=%u\n",dev.name.UTF8String,seed);
    const size_t n=ROWS*D*sizeof(float);
    float *base=storage(n),*queries=storage(QUERIES*D*sizeof(float)),
          *cpuScratch=storage(MAXB*ROWS*sizeof(float));
    float values[MAXB],best[QUERIES]; uint32_t indices[MAXB];
    inputs(base,ROWS*D,&gen);inputs(queries,QUERIES*D,&gen);
    // Get expected scores using the CPU and check a strided subset by exhaustive scalar search.
    for(int i=0;i<QUERIES;i+=MAXB){
        blas(base,queries+i*D,MAXB,cpuScratch,best+i,indices,0);
        for(int k=0;k<MAXB;k+=16)
            if(best[i+k]!=reference(base,queries+(i+k)*D))fail("scalar mismatch");
    }
    id<MTLBuffer> existing=buffer(dev,n),another=buffer(dev,n);
    memcpy(existing.contents,base,n);
    MPSMatrix *db=matrix(existing,ROWS,D,D,MPSDataTypeFloat32);
    MPSMatrix *staged=matrix(another,ROWS,D,D,MPSDataTypeFloat32);
    id<MTLBuffer> qs=buffer(dev,MAXB*D*4),scratch=buffer(dev,MAXB*ROWS*4),
        vals=buffer(dev,MAXB*STRIDE*4),ids=buffer(dev,MAXB*STRIDE*4);
    Engine *engines[CASES];
    int order[CASES];
    for(unsigned c=0;c<CASES;c++){
        order[c]=c;
        int b=sizes[c];
        engines[c]=makeEngine(dev,queue,b,db,staged,qs,scratch,vals,ids);
        for(int w=0;w<3;w++){
            blas(base,queries,b,cpuScratch,values,indices,w==1);
            check(base,queries,b,values,indices,best);
            (void)metal(engines[c],base,queries,b,values,indices,w==0);
            check(base,queries,b,values,indices,best);
        }
    }
    fprintf(stderr,"Scalar spot checks and warm-up passed.\n");
    printf("seed,block,batch,half,pos,path,call,start,wall_ns,device_ns\n");
    for(int block=0;block<(smoke?1:8);block++){
        shuffle(order,CASES,&plan);
        for(int ci=0;ci<CASES;ci++){
            int c=order[ci],b=sizes[c];
            int roles[PATHS]={STOCK,REPEAT,PAR,PAR_AGAIN,GPU,COPY};
            shuffle(roles,PATHS,&plan);
            int reps=smoke?2:iterations[c];
            for(int half=0;half<2;half++){
                int offsets[32];
                for(int i=0;i<reps;i++)offsets[i]=next(&plan)%(QUERIES-b+1);
                for(int pos=0;pos<PATHS;pos++){
                    int path=roles[half?PATHS-1-pos:pos];
                    uint64_t walls[32],devices[32];
                    for(int i=0;i<reps;i++){
                        const float *q=queries+offsets[i]*D;
                        uint64_t start=ns(),gpu=0;
                        if(path<=PAR_AGAIN)blas(base,q,b,cpuScratch,values,indices,path==PAR||path==PAR_AGAIN);
                        else gpu=metal(engines[c],base,q,b,values,indices,path==COPY);
                        walls[i]=ns()-start;
                        devices[i]=gpu;
                        check(base,q,b,values,indices,best+offsets[i]);
                    }
                    for(int i=0;i<reps;i++){
                        printf("%u,%d,%d,%d,%d,%s,%d,%d,%" PRIu64 ",%" PRIu64 "\n",
                            seed,block,b,half,pos,label[path],i,offsets[i],walls[i],devices[i]);
                    }
                }
            }
        }
        fflush(stdout);
    }
    fprintf(stderr,"All timed results checked.\n");
    free(cpuScratch);free(queries);free(base);
    return 0;
}}

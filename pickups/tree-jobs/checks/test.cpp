#include <atomic>
#include <cstdio>
#include <cassert>
static unsigned reported;
static std::atomic<unsigned> workerCount(0), workers(0);
#define ANNOYLIB_MULTITHREADED_BUILD
#include "src/annoylib.h"
#include "src/kissrandom.h"
using namespace Annoy;

void trial(const char *label, int features, int q, int jobs, unsigned expected) {
    reported = features; workerCount = 0; workers = 0;
    AnnoyIndex<int,float,Euclidean,Kiss32Random,AnnoyIndexMultiThreadedBuildPolicy> index(3);
    for (int i = 0; i < 48; i++) {
        float v[3] = {float(i), float(i % 3), float(i % 5)};
        assert(index.add_item(i,v));
    }
    assert(index.build(q,jobs));
    assert(index.get_n_trees() == q && workers.load() == expected);
    std::vector<int> ids;
    std::vector<float> ds;
    index.get_nns_by_item(7,3,200,&ids,&ds);
    assert(ids.size()==3 && ids[0]==7 && ds[0]==0);
    std::printf("OBS|%s|CPU workers started|%u\n",label,workerCount.load());
    std::printf("OBS|%s output|trees built|%d\n",label,index.get_n_trees());
}

int main() {
    trial("Six CPUs two trees",6,2,-1,48u);
    trial("Unknown CPU count",0,2,-1,1u);
    trial("Explicit two workers",6,4,2,3u);
    trial("Four workers one tree",2,1,4,8u);
}

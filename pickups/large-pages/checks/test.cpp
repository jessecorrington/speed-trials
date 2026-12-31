#include <iostream>
#include <fstream>
#include <cassert>
#include <limits>
#include <set>
#include <unistd.h>
#include "hnswlib/hnswlib.h"

using namespace hnswlib;

int main() {
    const size_t page = static_cast<size_t>(sysconf(_SC_PAGESIZE));
    assert(page > 0 && page <= 65536);
    const size_t n = 8 * page;
    VisitedList marks(n);
    marks.reset();
    assert(marks.curV == 1);
    const int valid = std::numeric_limits<vl_type>::max();
#ifdef TRIAL_DEFAULT
    assert(sizeof(vl_type)==2);
    printf("OBS|Default tag|bytes per entry|%zu\n",sizeof(vl_type));
#else
    printf("OBS|Host|page size in bytes|%zu\n",page);
    printf("OBS|Per worker|visited array bytes|%zu\n",sizeof(vl_type)*n);
    printf("OBS|Before full clear|nonzero stamps|%d\n",valid);
#endif
    for (size_t range : {n, size_t(128)}) {
        std::set<size_t> slots;
        for (size_t i=0; i<128; ++i) {
            size_t idx=((i*59)%128)*range/128;
            assert(marks.mass[idx] != marks.curV);
            marks.mass[idx]=marks.curV;
            slots.insert(idx*sizeof(vl_type)/page);
        }
#ifndef TRIAL_DEFAULT
        printf("OBS|%s|modeled host pages touched|%zu\n",range==n?"Spread":"Clustered",slots.size());
#endif
        marks.reset();
    }
    marks.curV=std::numeric_limits<vl_type>::max();
    marks.mass[n-1]=1;
    marks.reset();
    assert(marks.curV==1 && marks.mass[n-1]==0 && marks.mass[0]==0);

    std::ofstream out("results.bin",std::ios::binary);
    L2Space space(4);
    HierarchicalNSW<float> index(&space, 96, 8, 40, 21);
    for(int i=0;i<96;i++) {
        float v[4]={float(i),float(i%13),float(i%7),float(i%19)};
        index.addPoint(v,i);
    }
    index.setEf(48);
    float q[4]={37.f,11.f,2.f,18.f};
    auto expected=index.searchKnn(q,5);
    auto *pool=index.visited_list_pool_.get();
    assert(pool);
    VisitedList *held=pool->getFreeVisitedList();
    held->curV=std::numeric_limits<vl_type>::max();
    std::fill(held->mass,held->mass+96,1);
    pool->releaseVisitedList(held);
    auto got=index.searchKnn(q,5);
    assert(got.size()==5);
    while (!got.empty()) {
        assert(got.top()==expected.top());
        auto row=got.top();
        out.write(reinterpret_cast<const char*>(&row.first),sizeof(row.first));
        out.write(reinterpret_cast<const char*>(&row.second),sizeof(row.second));
        got.pop(); expected.pop();
    }
    assert(out);
}

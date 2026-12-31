#include <algorithm>
#include <cstdio>
#include <cassert>
#include <cstddef>
static size_t trialHeap, trialSlots, live, high;
struct TrialFrame {
    size_t bytes;
    explicit TrialFrame(size_t n):bytes(n) {
        live += n;
        high = std::max(live,high);
    }
    ~TrialFrame(){ live-=bytes; }
};
#include "src/annoylib.h"
#include "src/kissrandom.h"
using namespace Annoy;
int main() {
    FILE *out = fopen("results.bin","wb");
    assert(out);
    for (int n : {8, 256}) {
        trialHeap = high = 0;
        AnnoyIndex<int,float,Euclidean,Kiss32Random,AnnoyIndexSingleThreadedBuildPolicy> tree(24);
        for(int i=0;i<n;++i) {
            float item[24];
            for(int j=0;j<24;++j) item[j] = float((17 * i + 3 * j * j + i * j) % 97);
            item[0] = (float)i;
            assert(tree.add_item(i,item));
        }
        assert(tree.build(3) && tree.get_n_trees() == 3);
        assert(!live && !trialSlots);
        printf("OBS|%d vectors|peak recursive split-plane stack bytes|%zu\n",n,high);
        printf("OBS|%d workspace|heap bytes for split planes|%zu\n",n,trialHeap);
        printf("OBS|%d after build|remaining arena slots|%zu\n",n,trialSlots);
        for (int i=0; i<n; i+=17) {
            std::vector<int> ids;
            std::vector<float> ds;
            tree.get_nns_by_item(i,6,24,&ids,&ds);
            assert(!ids.empty() && ids[0]==i && ds[0]==0 && ds.size()==ids.size());
            fwrite(ids.data(),sizeof(int),ids.size(),out);
            fwrite(ds.data(),sizeof(float),ds.size(),out);
        }
    }
    fclose(out);
}

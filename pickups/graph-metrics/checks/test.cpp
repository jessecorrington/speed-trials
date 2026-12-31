#include <atomic>
#include <iostream>
#include <fstream>
#include <thread>
#include <cassert>
#include <algorithm>
#include <vector>
static std::atomic<unsigned long> events{0};
#include "hnswlib/hnswlib.h"

static hnswlib::DISTFUNC<float> original;
static int calls;
float interrupted(const void *a,const void *b,const void *p) {
    if (++calls == 2) throw 123;
    return original(a,b,p);
}

int main() {
    using namespace hnswlib;
    std::ofstream out("results.bin", std::ios::binary);
    for (int n : {1, 192}) {
        L2Space space(8);
        HierarchicalNSW<float> index(&space, n, 8, 64, 7);
        std::vector<float> values(n * 8);
        for (int i = 0; i < n; ++i) {
            float *row = values.data() + i * 8;
            for (int j = 0; j < 8; ++j) row[j] = ((i * 19 + j * (i + 7)) % 271) / 64.f;
            index.addPoint(row, i);
        }
        index.setEf(64);
        events = 0;
        index.metric_hops = index.metric_distance_computations = 0;
        auto execute = [&](bool record) {
            for (int q = 0; q < 9; ++q) {
                int row = (q * 47) % n;
                auto r = index.searchKnn(values.data() + 8 * row, std::min(n, 4));
                assert(r.size() == (size_t)std::min(n, 4));
                while (!r.empty()) {
                    auto item = r.top();
                    if (r.size() == 1) assert(item.first == 0 && item.second == (size_t)row);
                    if (record) out << item.second << "/" << item.first << " ";
                    r.pop();
                }
            }
        };
        execute(true);
        auto h = index.metric_hops.load(), d = index.metric_distance_computations.load();
        out << h << " " << d << "\n";
        std::cout << "OBS|" << n << " vectors|shared metric updates|" << events.load() << "\n";
        if (n == 192) std::cout << "OBS|Upper layer hops|visited lists|" << h << "\n";
        std::thread one(execute, false), two(execute, false);
        one.join();
        two.join();
        assert(index.metric_hops == 3 * h && index.metric_distance_computations == 3 * d);
        if (n == 192) {
            original = index.fstdistfunc_;
            index.fstdistfunc_ = interrupted;
            index.metric_hops = index.metric_distance_computations = 0;
            try {
                (void)index.searchKnn(values.data(), 4);
                assert(false);
            } catch (int code) { assert(code == 123); }
            index.fstdistfunc_ = original;
            assert(index.metric_hops.load()>0 && index.metric_distance_computations.load()>0);
            out << index.metric_hops.load() << "/" << index.metric_distance_computations.load() << "\n";
        }
    }
}

#include <cassert>
#include <iostream>
#include <vector>
#include "hnswlib/hnswlib.h"

int main() {
    using namespace hnswlib;
    for (size_t n : {0, 1, 4, 15, 16, 17, 31, 32, 63, 65, 128, 129, 513, 33025}) {
        L2SpaceI metric(n);
        auto f = metric.get_dist_func();
        bool plain = f == L2SqrI4x || f == L2SqrI;
        for (unsigned offset = 0; offset < 4; ++offset) {
            std::vector<unsigned char> a(n + 4), b(n + 4);
            int answer = 0;
            for (size_t i = 0; i < n; ++i) {
                a[offset + i] = offset == 0 ? 255 : (i * 5 + offset) % 256;
                b[offset + i] = offset == 0 ? 0 : (i * 13 + 97) % 256;
                int delta = int(a[offset + i]) - int(b[offset + i]);
                answer += delta * delta;
            }
            const auto *x = a.data() + offset, *y = b.data() + offset;
            assert(f(x, y, metric.get_dist_func_param()) == answer);
            assert(f(y, x, metric.get_dist_func_param()) == answer);
            assert(f(x, x, metric.get_dist_func_param()) == 0);
        }
#ifdef NO_MANUAL_VECTORIZATION
        assert(plain);
        if (n == 128) std::cout << "OBS|Portable 128|components on scalar source path|" << n << "\n";
#else
        if (n == 15 || n == 128 || n == 129)
            std::cout << "OBS|Dimension " << n << "|components on scalar source path|"
                      << (plain ? n : n % 16) << "\n";
#endif
    }
}

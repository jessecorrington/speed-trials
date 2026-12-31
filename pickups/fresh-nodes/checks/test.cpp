#include <cassert>
#include <cstdio>
#include <cstring>
#include <set>
static size_t trialFollows;
#include "tinyxml2.cpp"

int main() {
    using namespace tinyxml2;
    MemPoolT<64> pool;
    void *items[133] = {};
    std::set<void*> live;
    for (int i = 0; i < 133; ++i) {
        items[i] = pool.Alloc();
        pool.SetTracked();
        assert(live.insert(items[i]).second);
        memset(items[i], i, 64);
    }
    printf("OBS|Fresh slots|free-list links followed|%zu\n", trialFollows);
    trialFollows = 0;
    for (int i = 0; i < 133; i += 3) {
        live.erase(items[i]);
        pool.Free(items[i]);
    }
    for (int i = 0; i < 133; i += 3) {
        items[i] = pool.Alloc();
        pool.SetTracked();
        assert(live.insert(items[i]).second);
        memset(items[i], i, 64);
    }
    printf("OBS|Recycled slots|free-list links followed|%zu\n", trialFollows);
    for (int i = 0; i < 133; ++i) {
        assert(static_cast<unsigned char*>(items[i])[63] == i);
        pool.Free(items[i]);
    }
    assert(pool.CurrentAllocs()==0);
    pool.Clear();
    XMLDocument doc;
    assert(doc.Parse("<root><k a=\"v\"/><k>two</k></root>")==XML_SUCCESS);
    doc.RootElement()->DeleteChild(doc.RootElement()->FirstChild());
    assert(strcmp(doc.RootElement()->FirstChildElement("k")->GetText(),"two")==0);
    doc.Clear();
    assert(doc.Parse("<root><bad></root>")!=XML_SUCCESS);
    assert(doc.Parse("<n a=\"3\">ok</n>")==XML_SUCCESS);
    assert(doc.RootElement()->IntAttribute("a")==3);
}

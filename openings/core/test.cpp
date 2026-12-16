#include "index.hpp"
#include <cassert>
#include <iostream>
using namespace oe;
int main() {
    std::vector<std::string> lines{
        "e2e4","e2e4 e7e5","e2e4 e7e5 g1f3","e2e4 c7c5","d2d4","d2d4 d7d5",
        "d2d4 g8f6","g1f3 d7d5 d2d4","d2d4 d7d5 g1f3","e2e4 c7c5"
    };
    Index index;
    assert(index.search("").empty());
    for (size_t i=0;i<lines.size();++i)
        assert(index.insert(lines[i], i==7||i==8?"same-position":"position"+std::to_string(i), i));
    const std::vector<std::pair<std::string,std::vector<int>>> cases{
        {"",{0,1,2,3,4,5,6,7,8,9}},{"e2e4",{0,1,2,3,9}},{"e2e4 e7e5",{1,2}},
        {"e2e4 e7e5 g1f3",{2}},{"e2e4 c7c5",{3,9}},{"d2d4",{4,5,6,8}},{"d2d4 d7d5",{5,8}},
        {"d2d4 g8f6",{6}},{"g1f3",{7}},{"g1f3 d7d5",{7}},{"g1f3 d7d5 d2d4",{7}},
        {"d2d4 d7d5 g1f3",{8}},{"b2b3",{}},{"e2e3",{}},{"e2e4 g8f6",{}},{"d2d4 d7d6",{}},
        {"g1f3 g8f6",{}},{"e2e4 e7e5 g1f3 b8c6",{}},{"e2e4 e7e5 f1c4",{}},{"d2d4 d7d5 c2c4",{}}
    };
    for (const auto& test:cases) {
        auto ids=index.search(test.first);
        std::sort(ids.begin(),ids.end());
        assert(ids==test.second && linear(lines,test.first)==test.second);
    }
    assert((index.recognize("same-position")==std::vector<int>{7,8}));
    for (auto bad:{"","z2e4","e2e4 ","e2e4  e7e5","f1f1","a7a8k"}) assert(!index.insert(bad,"x",10));
    assert(index.search("").size()==10);
    History history;
    State result;
    assert(!history.pop(result));
    history.push({"previous","",0,-1});
    history.push({"next","e2e4",5,4});
    assert(history.pop(result) && result.fen=="next" && result.label==4 && result.node==5);
    assert(history.pop(result) && result.fen=="previous");
    assert(!history.pop(result));
    assert(accepts("d2d4",{"e2e4","d2d4"}));
    assert(!accepts("c2c4",{"e2e4","d2d4"}));
    assert(!accepts("",{""}));
    std::cout<<"20 hand-checked queries and edge-case tests passed\n";
}

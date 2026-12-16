#include "index.hpp"
#include <chrono>
#include <cstdlib>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <new>
#include <random>
using Clock=std::chrono::steady_clock;
static double us(Clock::time_point a,Clock::time_point b) {
    return std::chrono::duration<double,std::micro>(b-a).count();
}
static double median(std::vector<double> values) {
    std::sort(values.begin(),values.end());
    size_t n=values.size();
    return (values[(n-1)/2]+values[n/2])/2;
}
int main(int argc,char** argv) {
    if(argc!=3) return 2;
    std::ofstream summary(argv[1]),detail(argv[2]);
    summary<<"sequences,build_ms,index_bytes,nodes,trie_us_per_query,linear_us_per_query\n";
    detail<<"sequences,query_id,prefix,characters,matches,trie_median_us,linear_median_us\n";
    // Synthetic token sequences share one of eight common opening starts.
    // Suffix tokens stress the data structure; these are not full chess games.
    const std::vector<std::string> starts{"e2e4 e7e5","e2e4 c7c5","e2e4 e7e6","e2e4 c7c6",
        "d2d4 d7d5","d2d4 g8f6","c2c4 e7e5","g1f3 d7d5"};
    const std::vector<std::string> suffix{"g1f3","b8c6","f1c4","g8f6","f1b5","a7a6","d2d4","c5d4",
        "c2c3","d7d6","b1c3","g7g6","c1g5","f8g7","e1g1","e8g8"};
    std::mt19937 rng(250169);
    std::vector<std::string> population;
    for(int i=0;i<50000;++i) {
        std::string line=starts[rng()%starts.size()];
        for(int j=0;j<7;++j) line+=" "+suffix[rng()%suffix.size()];
        population.push_back(line);
    }
    volatile size_t checksum=0;
    for(size_t n:{100,1000,10000,50000}) {
        std::vector<std::string> lines(population.begin(),population.begin()+n);
        auto begin=Clock::now();
        oe::Index index;
        for(size_t i=0;i<n;++i) if(!index.insert(lines[i],"",i)) return 3;
        auto built=Clock::now();
        size_t indexBytes=index.storageEstimate();
        std::mt19937 queryRng(654321);
        std::vector<std::string> queries;
        std::vector<size_t> matches;
        for(int i=0;i<200;++i) {
            auto line=lines[queryRng()%n];
            size_t plies=i%4==0?1:i%4==1?3:8;
            auto query=i%4==3?"h2h4":line.substr(0,plies*5-1);
            queries.push_back(query);
            auto trie=index.search(query);
            std::sort(trie.begin(),trie.end());
            if(trie!=oe::linear(lines,query)) return 4;
            matches.push_back(trie.size());
        }
        std::vector<double> means[2];
        std::vector<double> timings[2][200];
        for(int run=0;run<20;++run) {
            for(int phase=0;phase<2;++phase) {
                int algorithm=(phase+run)%2;
                double total=0;
                for(int j=0;j<200;++j) {
                    auto t=Clock::now();
                    auto ids=algorithm?oe::linear(lines,queries[j]):index.search(queries[j]);
                    auto elapsed=us(t,Clock::now());
                    checksum+=ids.size();
                    total+=elapsed;
                    timings[algorithm][j].push_back(elapsed);
                }
                means[algorithm].push_back(total/200);
            }
        }
        summary<<n<<','<<us(begin,built)/1000<<','<<indexBytes<<','<<index.nodeCount()<<','
            <<median(means[0])<<','<<median(means[1])<<std::endl;
        for(size_t j=0;j<200;++j) detail<<n<<','<<j<<','<<queries[j]<<','<<queries[j].size()<<','
            <<matches[j]<<','<<median(timings[0][j])<<','<<median(timings[1][j])<<'\n';
        std::cout<<"Verified and timed "<<n<<" sequences"<<std::endl;
    }
    return checksum==0?1:0;
}

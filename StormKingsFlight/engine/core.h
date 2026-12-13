#pragma once
// Freestanding WebAssembly math and small static containers
using uint32_t = unsigned;
namespace std {
template<class T> class initializer_list {
 const T* first; __SIZE_TYPE__ count;
 constexpr initializer_list(const T* p, __SIZE_TYPE__ n):first(p),count(n){}
 public:
 constexpr initializer_list():first(nullptr),count(0){}
 constexpr const T* begin()const{return first;}
 constexpr const T* end()const{return first+count;}
};
}
extern "C" {
float sinf(float);float cosf(float);float powf(float,float);float atanf(float);float atan2f(float,float);
}
float sqrtf(float v){return __builtin_sqrtf(v);}
float floorf(float v){return __builtin_floorf(v);}
float fmodf(float x,float y){return x-y*__builtin_truncf(x/y);}
float fabsf(float x){return __builtin_fabsf(x);}
template<class T>T abs(T v){return v>0?v:-v;}
template<class T>T min(T a,T b){return a<b?a:b;}
template<class T>T max(T a,T b){return a>b?a:b;}
template<class T,int capacity> struct List{
 T items[capacity];int len=0;
 void push_back(T p){if(len<capacity)items[len++]=p;}
 T* begin(){return items;} T* end(){return items+len;}
};
#define EXPORT(name) extern "C" __attribute__((export_name(#name)))
template<class T>void swap(T& a,T& b){T tmp=a;a=b;b=tmp;}

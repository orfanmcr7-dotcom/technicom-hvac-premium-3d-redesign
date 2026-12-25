"""Copy the finished bake from art/out into the site."""
import glob,json,os,shutil
A=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(A);H=R+'/public/house';os.makedirs(H,exist_ok=True)
for f in [A+'/out/house.bin',A+'/out/cars.bin']+glob.glob(A+'/out/lm/*.webp'):shutil.copy(f,H)
shutil.copy(A+'/out/glass.json',R+'/src/three/glass.json')
json.dump({k:json.load(open(f'{A}/out/lm/{k}.json')) for k in('ext','pav','ground','in1','in2','in3')},open(R+'/src/three/light.json','w'))
print('installed',sum(os.path.getsize(f) for f in glob.glob(H+'/*'))//1024,'KB')

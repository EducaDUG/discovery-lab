# find magenta marker onsets in raw.webm, write marks.txt using names from the log order
import sys, subprocess, numpy as np
W=sys.argv[1]; names=[l.split()[0] for l in open(sys.argv[2]) if len(l.split())==2 and l.split()[1].replace('.','').isdigit()]
fps=10
raw=subprocess.run(["ffmpeg","-v","error","-i",f"{W}/raw.webm","-vf",f"fps={fps},crop=6:6:1274:714","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True).stdout
fr=np.frombuffer(raw,np.uint8).reshape(-1,6,6,3).mean(axis=(1,2))
on=(fr[:,0]>200)&(fr[:,1]<80)&(fr[:,2]>200)
t=[i/fps for i in range(1,len(on)) if on[i] and not on[i-1]]
print(len(t),"markers for",len(names),"names")
open(f"{W}/marks.txt","w").write("\n".join(f"{n} {x:.2f}" for n,x in zip(names,t)))
print(open(f"{W}/marks.txt").read())

# read numbered markers (magenta at x 1268-1280 + 5 bit squares to its left) from raw.webm -> marks.txt
import sys, subprocess, numpy as np
W=sys.argv[1]; names=[l.split()[0] for l in open(sys.argv[2]) if len(l.split())==2 and l.split()[1].replace('.','').isdigit()]
fps=10
raw=subprocess.run(["ffmpeg","-v","error","-i",f"{W}/raw.webm","-vf",f"fps={fps},crop=72:12:1208:708","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True).stdout
fr=np.frombuffer(raw,np.uint8).reshape(-1,12,72,3).astype(int)
found={}
for i,f in enumerate(fr):
    m=f[3:9,63:69].mean(axis=(0,1))
    if m[0]>190 and m[1]<90 and m[2]>190:
        bits=[f[3:9,3+12*b:9+12*b].mean()>128 for b in range(5)]
        idx=sum(1<<(4-b) for b in range(5) if bits[b])
        if idx<len(names) and names[idx] not in found: found[names[idx]]=i/fps
print(len(found),"of",len(names))
open(f"{W}/marks.txt","w").write("\n".join(f"{n} {found[n]:.2f}" for n in names if n in found))
print(open(f"{W}/marks.txt").read())

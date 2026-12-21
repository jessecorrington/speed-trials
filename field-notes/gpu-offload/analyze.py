"""Recompute the CPU versus Metal screen from local raw observations, Python 3.10+."""
import csv
import sys
from pathlib import Path
from statistics import mean,median
from collections import defaultdict

SIZES={1:32,8:20,32:12,64:10,128:6,256:4}
ROLES=("cpu","cpu_again","parallel","parallel_again","metal","metal_copy")

def require(condition,message):
    if not condition:raise ValueError(message)

def analysis(path,seed):
    groups=defaultdict(list)
    with path.open() as f:
        for row in csv.DictReader(f):
            require(int(row["seed"])==seed,"seed")
            b,k,h,i=int(row["batch"]),int(row["block"]),int(row["half"]),int(row["call"])
            role=row["path"]
            wall,gpu=int(row["wall_ns"]),int(row["device_ns"])
            require(b in SIZES and k in range(8) and h in (0,1) and role in ROLES,"schedule")
            require(wall>0 and 0<=gpu<=wall and (gpu>0)==role.startswith("metal"),"clock")
            require(0<=int(row["start"])<=1024-b,"query offset")
            cell=groups[b,k,h,role]
            require(i==len(cell),"order or duplicate")
            cell.append((wall,gpu,int(row["start"]),int(row["pos"])))
    out=[]
    for b,reps in SIZES.items():
        times={}
        for k in range(8):
            order=[]
            for h in (0,1):
                pos=[]
                inputs=[]
                for role in ROLES:
                    cell=groups[b,k,h,role]
                    require(len(cell)==reps and len({x[3] for x in cell})==1,"incomplete arm")
                    inputs.append(tuple(x[2] for x in cell))
                    pos.append(cell[0][3])
                    times[k,h,role]=mean(x[0] for x in cell)
                require(len(set(inputs))==1 and sorted(pos)==list(range(6)),"unequal work")
                order.append(pos)
            require(all(a+bpos==5 for a,bpos in zip(*order)),"unbalanced order")
        def paired(base,variant):
            return [100*(1-mean(times[k,h,variant]/times[k,h,base] for h in (0,1))) for k in range(8)]
        def duration(role,column=0):
            return median(mean(x[column] for x in groups[b,k,h,role]) for k in range(8) for h in (0,1))/1000
        for base in ("cpu","parallel"):
            aa=median(abs(r) for r in paired(base,base+"_again"))
            for gpu in ("metal","metal_copy"):
                saving=paired(base,gpu)
                saved=median(saving)
                wins=sum(x>0 for x in saving)
                out.append(dict(seed=seed,batch=b,baseline=base,candidate=gpu,cpu_us=duration(base),
                    gpu_us=duration(gpu),device_us=duration(gpu,1),saved_pct=saved,aa_pct=aa,
                    low_pct=min(saving),high_pct=max(saving),faster_blocks=wins,
                    passes=saved>=10 and wins>=7 and saved>2*aa))
    return out

def main(folder):
    rows=analysis(folder/"first.csv",819127)+analysis(folder/"repeat.csv",6493519)
    with (folder/"comparisons.csv").open("w",newline="") as f:
        writer=csv.DictWriter(f,fieldnames=rows[0].keys())
        writer.writeheader()
        for row in rows:
            writer.writerow({k:("%.6f"%v if isinstance(v,float) else v) for k,v in row.items()})
    print("Seed       B     CPU  CPU par.     GPU  Recopy  Device    GPU savings vs both CPU paths (%)")
    for i in range(0,len(rows),4):
        x,y,z,w=rows[i:i+4]
        print("%-9d%3d%8.1f%10.1f%8.1f%8.1f%8.1f    %+6.1f  %+6.1f"%(x["seed"],x["batch"],x["cpu_us"],z["cpu_us"],x["gpu_us"],y["gpu_us"],x["device_us"],x["saved_pct"],z["saved_pct"]))
    for role in ("metal","metal_copy"):
        print("Passes screen:",role,[b for b in SIZES if all(t["passes"] for t in rows if t["candidate"]==role and t["batch"]==b)])

if __name__=="__main__":main(Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent/"data")

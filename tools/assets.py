import numpy as np,base64,io,json
from PIL import Image
P='/tmp/claude-0/s/028446146700/scratchpad/dl/pnp/'
def hexrgb(h):return np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
def gmap(g,c0,c1,c2,lo=70,hi=245,gam=1.15):
    t=np.clip((np.array(g,float)-lo)/(hi-lo),0,1)**gam;c0,c1,c2=map(hexrgb,(c0,c1,c2))
    t=t[...,None];lo=c0+(c1-c0)*np.clip(t*2,0,1);hi=c1+(c2-c1)*np.clip(t*2-1,0,1)
    return Image.fromarray(np.where(t<.5,lo,hi).astype('uint8'),'RGB')
LIB=('#08203a','#2a72b2','#fcf2d8');FAS=('#340903','#d8441d','#fcf0d4');HIT=('#150403','#9c2410','#f4dcb4')
JA=('#0f3a2c','#3f8f6c','#fcf2d8');NEIN=('#2e0a05','#a83a18','#fcf2d8');GOLD=('#2b1d14','#9b7a35','#f4e8c8')
def gray(n):return Image.open(P+'im-%03d.jpg'%n).convert('L')
def cell(n,x,y,w=645,h=935,m=5):return gray(n).crop((x+m,y+m,x+w-m,y+h-m))
out={};
def put(name,img,fmt='JPEG',size=None,q=90):
    if size:img=img.resize(size,Image.LANCZOS)
    b=io.BytesIO();img.save(b,fmt,quality=q) if fmt=='JPEG' else img.save(b,fmt,optimize=True)
    out[name]='data:image/%s;base64,'%fmt.lower()+base64.b64encode(b.getvalue()).decode();print(name,img.size,len(b.getvalue())//1024,'KB')
    img.save(P+'out_'+name+('.jpg' if fmt=='JPEG' else '.png'))
CS=(320,464)
put('roleL',gmap(cell(7,196,282),*LIB),size=CS)
put('roleF',gmap(cell(8,2455,257),*FAS),size=CS)
put('roleH',gmap(cell(8,1704,257),*HIT),size=CS)
put('partyL',gmap(cell(9,215+749*2,296-0,640,930),*LIB),size=CS)
put('partyF',gmap(cell(9,215,296,640,930),*FAS),size=CS)
put('ja',gmap(cell(5,201,277),*JA),size=CS)
put('nein',gmap(cell(6,197,284),*NEIN),size=CS)
put('policyL',gmap(gray(4).crop((1292,614,1734,1289)),*LIB),size=(300,458))
put('policyF',gmap(gray(2).crop((448,276,1122,714)).rotate(-90,expand=True),*FAS),size=(300,458))
def board(n,lib):
    im=gray(n);L=im.crop((150,221,1644,2326));R=im.crop((1650,221,3147,2326))
    a,b=(R.rotate(-90,expand=True),L.rotate(90,expand=True)) if lib else (L.rotate(-90,expand=True),R.rotate(90,expand=True))
    c=Image.new('L',(a.width+b.width,max(a.height,b.height)),255);c.paste(a,(0,0));c.paste(b,(a.width,0));return c
put('boardL',gmap(board(10,1),*LIB),size=(2048,728),q=88)
for k,n in((5,11),(7,12),(9,13)):put('boardF%d'%k,gmap(board(n,0),*FAS),size=(2048,728),q=88)
# placards from page 3
g3=gray(3)
ch=g3.crop((1127,317,1664,2311)).rotate(-90,expand=True);pr=g3.crop((2380,317,2855,2311)).rotate(-90,expand=True)
put('chan',gmap(ch,*FAS),size=(768,int(768*ch.height/ch.width)));put('pres',gmap(pr,*LIB),size=(768,int(768*pr.height/pr.width)))
lg=Image.open(P+'im-001.jpg').convert('L');bb=Image.eval(lg,lambda v:255-v).getbbox();lg=lg.crop(bb)
put('logo',gmap(lg,'#2b1d14','#d8532b','#f1e3c1'),size=(720,int(720*lg.height/lg.width)),q=92)
open('/tmp/claude-0/s/028446146700/scratchpad/proj/js/assets.js','w').write('/* Official Secret Hitler print-and-play artwork (greyscale), (c) Goat, Wolf & Cabbage, CC BY-NC-SA 4.0, https://secrethitler.com. Cropped, rotated and colour-mapped for this prototype. */\nwindow.SH_ASSETS='+json.dumps(out)+';\n')

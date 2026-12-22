from PIL import Image
import numpy as np
from pathlib import Path
w,h=1440,900
Y,X=np.mgrid[0:h,0:w].astype('float32'); X=X/w; Y=Y/h
rng=np.random.default_rng(41)
grain=rng.normal(0,0.008,(h,w))
def color(c): return np.array(c)/255
def blend(a,b,t): return color(a)[None,None,:]*(1-t[:,:,None])+color(b)[None,None,:]*t[:,:,None]
def save(name,img):
    im=Image.fromarray(np.uint8(np.clip(img+grain[:,:,None],0,1)*255))
    im.save(Path('public/wallpapers')/(name+'.webp'),quality=83,method=5)
def folds(name,base,hi,accent,phase,angle):
    u=(X-.5)*np.cos(angle)+(Y-.5)*np.sin(angle); v=-(X-.5)*np.sin(angle)+(Y-.5)*np.cos(angle)
    z=np.sin(8*u+3*np.sin(5*v+phase)+1.8*np.cos(4*u-4*v))
    ridge=np.power((1+np.sin(8*u+3*np.sin(5*v+phase)+1.8*np.cos(4*u-4*v)))/2,11)
    shade=np.clip(.18+.3*z+.22*np.sin(14*v+z*3),0,1)
    im=blend(base,hi,shade)+ridge[:,:,None]*color(accent)*.72
    vign=np.clip(1-.85*((X-.5)**2+(Y-.5)**2),0,1)
    save(name,im*vign[:,:,None])
folds('liquid-onyx',(4,5,9),(67,73,90),(220,232,255),1,.62)
folds('iridescent',(11,4,25),(85,28,110),(82,240,220),2,1.1)
folds('solar-metal',(10,4,3),(119,40,16),(255,191,85),3,-.6)
folds('frosted',(6,22,43),(49,119,165),(195,240,255),4,.9)
folds('jade',(3,16,12),(22,83,69),(116,243,161),5,-1.1)
folds('ultraviolet',(9,5,27),(57,40,132),(179,123,255),6,.2)
def landscape(name, sky1,sky2, layers, sun):
    t=np.clip(Y*1.4,0,1); im=blend(sky1,sky2,t)
    sx,sy=.73,.28
    d=np.sqrt(((X-sx)*1.6)**2+(Y-sy)**2)
    im+=np.exp(-d*14)[:,:,None]*color(sun)*.4
    im[d<.081]=color(sun)
    for i,c in enumerate(layers):
        a=.48+i*.102
        line=a+.048*np.sin(X*(7+i*3)+i*1.2)+.039*np.sin(X*(20+i*8)+2*i)+.025*np.sin(X*(43+i*17)+i)
        im=np.where((Y>line)[:,:,None],color(c),im)
    save(name,im)
landscape('desert-dusk',(25,15,53),(221,110,93),[(120,74,103),(82,47,67),(53,32,53),(25,19,37)],(255,184,121))
landscape('alpine-blue',(11,28,62),(128,189,220),[(78,122,152),(48,84,121),(26,52,82),(9,27,50)],(203,232,247))
landscape('misty-forest',(14,38,42),(118,172,148),[(76,122,112),(41,88,80),(18,59,56),(6,28,31)],(198,229,193))
def orbit(name,base,glow,planet):
    im=blend(base,glow,np.exp(-((X-.58)**2+(Y-.47)**2)*12)*.45)
    stars=rng.random((h,w))>.9987; im[stars]+=rng.uniform(.2,.9,(stars.sum(),1))
    dx=(X-.53)*1.6; dy=Y-.48; d=np.sqrt(dx**2+dy**2)
    p=d<.27
    s=np.clip(.34-dx-dy*.4,0,1)
    im[p]=blend(base,planet,s)[p]
    rim=np.exp(-np.abs(d-.27)*100)*.63
    im+=rim[:,:,None]*color(glow)
    u=dx*.91+dy*.41; v=-dx*.41+dy*.91
    r=np.sqrt(u*u+(v*3.6)**2)
    ring=np.exp(-((r-.39)*140)**2)+.5*np.exp(-((r-.45)*110)**2)
    ring*=((~p)|(v>0))
    im+=ring[:,:,None]*color(glow)*.8
    save(name,im)
orbit('silent-orbit',(4,7,18),(100,164,255),(106,132,198))
orbit('ember-planet',(12,4,7),(255,99,35),(171,79,46))
orbit('amethyst-orbit',(9,4,20),(181,105,255),(112,64,145))

import sys, json, colorsys
import os as _os; WORK = _os.environ.get("PS_WORK", "/home/claude")
sys.path.insert(0, sys.argv[1])
from palette import tokens_for_hue
def lum(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c: c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)
def cr(a,b):
    la,lb=sorted([lum(a),lum(b)],reverse=True); return (la+0.05)/(lb+0.05)
S = {
 'ps-lavender': dict(name='Lavender dusk', hue=255,
   L=dict(night='#3F3270', **{'night-deep':'#2C2252','night-ink':'#F4F1FC','night-ink-2':'#D6CFF0'}, paper='#F7F5FC', tint='#ECE8F7', side='#F1EEFA', ink='#221C38', **{'ink-2':'#463F5E','ink-3':'#5F5878'}, rule='#DDD7EF', accent='#B9473D', **{'leaf-ink':'#A2453C','hero-a':'#ECE8F7','hero-b':'#FBE3DF','hero-c':'#FDF0EC','petal-a':'#FDF0EC','petal-b':'#CFC6EE'}),
   D=dict(night='#0E0C16', **{'night-deep':'#09080F','night-ink':'#E6E1F5','night-ink-2':'#BDB4DA'}, paper='#13111C', surface='#1E1A2C', tint='#272043', side='#110F19', ink='#E6E1F5', **{'ink-2':'#C4BCDD','ink-3':'#9E96BA'}, rule='#2E2843', accent='#F08A80', **{'accent-ink':'#2A0D09','leaf-ink':'#F08A80','hero-a':'#272043','hero-b':'#3B1F1C','hero-c':'#1E1A2C','petal-a':'#C4B9EA','petal-b':'#7D6FB3'})),
 'ps-lagoon': dict(name='Lagoon', hue=185,
   L=dict(night='#1B5E63', **{'night-deep':'#124347','night-ink':'#F1FAFA','night-ink-2':'#C6E3E3'}, paper='#F4FAFA', tint='#E2F1F1', side='#EDF6F6', ink='#143033', **{'ink-2':'#36504F','ink-3':'#536B6B'}, rule='#CFE3E3', accent='#B35A1F', **{'leaf-ink':'#A0521C','hero-a':'#E2F1F1','hero-b':'#FBE7D6','hero-c':'#FDF2E8','petal-a':'#FDF2E8','petal-b':'#B5DCDC'}),
   D=dict(night='#0A1415', **{'night-deep':'#070E0F','night-ink':'#DCEEEE','night-ink-2':'#A9D6D6'}, paper='#0F1A1B', surface='#172526', tint='#16302F', side='#0C1617', ink='#DCEEEE', **{'ink-2':'#B3CFCF','ink-3':'#8BAEAE'}, rule='#24393A', accent='#F09A5E', **{'accent-ink':'#2A1305','leaf-ink':'#F09A5E','hero-a':'#16302F','hero-b':'#3A2516','hero-c':'#172526','petal-a':'#A9D6D6','petal-b':'#4F8E8E'})),
 'ps-sage': dict(name='Sage and clay', hue=100,
   L=dict(night='#3E5A3A', **{'night-deep':'#2B4128','night-ink':'#F2F6EE','night-ink-2':'#CFDDC7'}, paper='#F6F8F2', tint='#E7EEDF', side='#EFF3EA', ink='#1E2A1C', **{'ink-2':'#3F4C3C','ink-3':'#5A6656'}, rule='#D6E0CC', accent='#A3522F', **{'leaf-ink':'#954A2A','hero-a':'#E7EEDF','hero-b':'#F5E1D6','hero-c':'#FAEFE8','petal-a':'#FAEFE8','petal-b':'#C5D6B9'}),
   D=dict(night='#0C120B', **{'night-deep':'#080C07','night-ink':'#E1EAD9','night-ink-2':'#B9CDAE'}, paper='#111810', surface='#1B2519', tint='#22301F', side='#0E140D', ink='#E1EAD9', **{'ink-2':'#BFCDB6','ink-3':'#97A88D'}, rule='#2A3727', accent='#DA8A68', **{'accent-ink':'#2A1006','leaf-ink':'#DA8A68','hero-a':'#22301F','hero-b':'#3A2116','hero-c':'#1B2519','petal-a':'#B9CDAE','petal-b':'#5E7A52'})),
 'ps-harbor': dict(name='Harbor', hue=205,
   L=dict(night='#234B66', **{'night-deep':'#173448','night-ink':'#EFF5FA','night-ink-2':'#C4D7E6'}, paper='#F4F8FB', tint='#E3EDF4', side='#EDF3F8', ink='#15283A', **{'ink-2':'#36495B','ink-3':'#536475'}, rule='#CFDDE8', accent='#8A5A06', **{'leaf-ink':'#7E5306','hero-a':'#E3EDF4','hero-b':'#FAEBCF','hero-c':'#FDF5E6','petal-a':'#FDF5E6','petal-b':'#B6CDE0'}),
   D=dict(night='#09111A', **{'night-deep':'#060B11','night-ink':'#DDE8F1','night-ink-2':'#A9C6DE'}, paper='#0E1720', surface='#15222E', tint='#1A2F42', side='#0B141C', ink='#DDE8F1', **{'ink-2':'#B5C8D8','ink-3':'#8CA3B8'}, rule='#233547', accent='#EBB24E', **{'accent-ink':'#2A1A02','leaf-ink':'#EBB24E','hero-a':'#1A2F42','hero-b':'#3A2A0C','hero-c':'#15222E','petal-a':'#A9C6DE','petal-b':'#4F7898'})),
}
out={}; bad=0
for k,s in S.items():
    L,D,_=tokens_for_hue(s['hue'])
    L=dict(L); L.update(s['L']); D=dict(D); D.update(s['D'])
    for mode,t in (('L',L),('D',D)):
        checks=[('ink','paper'),('ink-2','paper'),('ink-3','paper'),('ink-3','surface'),('ink-2','tint'),('night-ink','night'),('night-ink-2','night'),('accent-ink','accent'),('accent','paper'),('accent','surface'),('leaf-ink','surface')]
        for a,b in checks:
            c=cr(t[a],t[b])
            if c<4.5: bad+=1; print(k,mode,a,'on',b,round(c,2))
    out[k]={'name':s['name'],'light':L,'dark':D}
print('failures',bad)
json.dump(out,open(WORK + '/build/schemes.json','w'),indent=1)

"""Pictures of the course home, of the outline slides and of the four stress states
(images/cartes/*.svg), and the stress scale of chapter 2 (images/echelle-contraintes*.svg).
Run from anywhere:  python3 cartes.py     Standard library only.
"""
import math, os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','')
N,R,B,G,Y,P,L='#031C59','#D66547','#008BD2','#0F8B6E','#D99A00','#8E44AD','#d6ebf7'
def ar(x1,y1,x2,y2,c,w=3,h=9):
    a=math.atan2(y2-y1,x2-x1); bx,by=x2-h*math.cos(a),y2-h*math.sin(a); s=h*.5
    return f'<path d="M{x1},{y1}L{bx:.1f},{by:.1f}" stroke="{c}" stroke-width="{w}" fill="none"/><path d="M{x2},{y2}L{bx-s*math.sin(a):.1f},{by+s*math.cos(a):.1f}L{bx+s*math.sin(a):.1f},{by-s*math.cos(a):.1f}Z" fill="{c}"/>'
def save(n,b,w=240,h=130,t=''):
    open(D+n,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" font-family="Inter, Helvetica, Arial, sans-serif">{t}{b}</svg>\n')
ring=lambda cx,cy,ro,ri,f=L:f'<path fill-rule="evenodd" d="M{cx-ro},{cy}a{ro},{ro} 0 1,0 {2*ro},0a{ro},{ro} 0 1,0 {-2*ro},0ZM{cx-ri},{cy}a{ri},{ri} 0 1,0 {2*ri},0a{ri},{ri} 0 1,0 {-2*ri},0Z" fill="{f}" stroke="{N}" stroke-width="2"/>'
# 1 scales: organ -> cube -> cells
cells=''.join(f'<ellipse cx="{x}" cy="{y}" rx="9" ry="6" fill="#fff" stroke="{R}" stroke-width="1.6"/><circle cx="{x}" cy="{y}" r="2" fill="{R}"/>' for x,y in[(172,48),(195,46),(178,64),(202,63),(170,80),(193,80)])
save('cartes/1.svg',ring(62,65,40,20)+f'<rect x="88" y="57" width="13" height="13" fill="{Y}" stroke="{N}" stroke-width="1.5"/><path d="M101,57L156,32M101,70L156,96" stroke="{N}" stroke-dasharray="4 3"/><rect x="156" y="32" width="62" height="64" fill="{L}" stroke="{N}" stroke-width="2"/>'+cells)
# 2 cut + traction vector
save('cartes/2.svg',f'<path d="M36,30H140L108,100H36Z" fill="{L}" stroke="{N}" stroke-width="2"/><path d="M140,30L108,100" stroke="{Y}" stroke-width="4"/>'+ar(124,65,206,65,G,3.5,11)+ar(124,65,160,81,Y,2.5)+ar(34,65,8,65,G,3.5,10))
# 3 square to sheared quad
save('cartes/3.svg',f'<path d="M30,38h54v54h-54Z" fill="none" stroke="{N}" stroke-width="2" stroke-dasharray="5 4"/><path d="M57,38v54M30,65h54" stroke="{N}" stroke-opacity=".35"/>'+ar(98,65,130,65,B)+f'<path d="M146,98L206,86L222,30L162,42Z" fill="{L}" stroke="{N}" stroke-width="2"/><path d="M176,92L192,36M154,70L214,58" stroke="{N}" stroke-opacity=".35"/>')
# 4 curve and tangent
save('cartes/4.svg',f'<path d="M34,108H214M34,108V18" stroke="{N}" stroke-width="2" fill="none"/><path d="M34,108C90,96 150,84 196,20" stroke="{N}" stroke-width="3" fill="none"/><path d="M34,108L204,72" stroke="{R}" stroke-width="2.5" stroke-dasharray="6 4"/><rect x="34" y="18" width="52" height="90" fill="{G}" fill-opacity=".13"/>')
# 5 clamped body, load
hat=''.join(f'<path d="M34,{y}l-10,9" stroke="{N}" stroke-width="1.5"/>' for y in range(34,96,10))
save('cartes/5.svg',f'<path d="M34,30V100" stroke="{N}" stroke-width="3"/>'+hat+f'<rect x="34" y="46" width="150" height="38" fill="{L}" stroke="{N}" stroke-width="2"/>'+''.join(ar(x,16,x,44,G,2.6,8) for x in(100,124,148,172))+ar(184,65,224,65,R,3))
# 6 metal and J curve
save('cartes/6.svg',f'<path d="M34,108H214M34,108V18" stroke="{N}" stroke-width="2" fill="none"/><path d="M34,108L56,52C70,34 120,32 190,40" stroke="{N}" stroke-opacity=".45" stroke-width="2.5" fill="none"/><path d="M34,108C100,106 120,96 140,72L172,22" stroke="{R}" stroke-width="3.5" fill="none"/>')
# 7 opened artery
a=math.radians(38);cx,cy,ro,ri=176,65,42,22
p=lambda r,t:f'{cx+r*math.cos(t):.1f},{cy+r*math.sin(t):.1f}'
save('cartes/7.svg',ring(60,65,38,18)+ar(106,65,128,65,B,3)+f'<path d="M{p(ro,a)}A{ro},{ro} 0 1 1 {p(ro,-a)}L{p(ri,-a)}A{ri},{ri} 0 1 0 {p(ri,a)}Z" fill="{L}" stroke="{N}" stroke-width="2"/><path d="M{p(ro+4,a)}L{cx},{cy}L{p(ro+4,-a)}" fill="none" stroke="{R}" stroke-width="1.8" stroke-dasharray="4 3"/>')
# stress scale
def scale(n,lab,cap):
    X=lambda kpa:250+(math.log10(kpa)-0.7)*98
    b=''
    for e,t in zip((1,2,3,4,5),cap): b+=f'<path d="M{X(10**e):.0f},22V226" stroke="{N}" stroke-opacity=".14"/><text x="{X(10**e):.0f}" y="246" font-size="14" text-anchor="middle" fill="{N}">{t}</text>'
    for i,(l,lo,hi,c) in enumerate(lab):
        y=42+i*40; x1,x2=X(lo),X(hi)
        b+=f'<text x="236" y="{y+5}" text-anchor="end" font-size="15" fill="{N}">{l}</text>'
        b+=f'<circle cx="{x1:.0f}" cy="{y}" r="8" fill="{c}"/>' if lo==hi else f'<rect x="{x1:.0f}" y="{y-8}" width="{x2-x1:.0f}" height="16" rx="8" fill="{c}"/>'
    save(n,b,720,256,t='<rect width="720" height="256" rx="10" fill="#f4f8fc"/>')
v=[(16,16,B),(10,30,B),(100,200,R),(2e4,8e4,R),(1e5,1e5,N)]
scale('echelle-contraintes.svg',[(l,)+x for l,x in zip(['Pression artérielle','Appui prolongé sur la peau','Paroi de l’aorte','Tendon d’Achille en course','Rupture de l’os cortical'],v)],['10 kPa','100 kPa','1 MPa','10 MPa','100 MPa'])
save('cartes/labo.svg',f'<path d="M52,28h-10v74h10M188,28h10v74h-10" stroke="{N}" stroke-width="3" fill="none"/>'+''.join(f'<rect x="{x}" y="{y}" width="56" height="28" rx="5" fill="{c}" fill-opacity=".2"/><text x="{x+28}" y="{y+20}" text-anchor="middle" font-size="17" fill="{N}">{t}</text>' for x,y,c,t in[(58,34,R,'20'),(126,34,P,'10'),(58,70,P,'10'),(126,70,B,'−5')]))
save('cartes/td.svg',f'<path d="M20,46H220V84H20Z" fill="{L}" stroke="{N}" stroke-width="2"/><circle cx="120" cy="65" r="10" fill="#fff" stroke="{N}" stroke-width="2"/><path d="M106,55q14,-15 28,0M106,75q14,15 28,0" stroke="{R}" stroke-width="5" fill="none"/>'+ar(26,28,4,28,G)+ar(214,28,236,28,G))
# four stress states (chapter 2)
sq=f'<rect x="88" y="33" width="64" height="64" fill="{L}" stroke="{N}" stroke-width="2"/>'
P2='#8E44AD'
save('cartes/etat-traction.svg',sq+ar(152,65,200,65,R,3.5,11)+ar(88,65,40,65,R,3.5,11))
save('cartes/etat-cisaillement.svg',sq+ar(162,95,162,35,P2,3.5,11)+ar(78,35,78,95,P2,3.5,11)+ar(90,23,150,23,P2,3.5,11)+ar(150,107,90,107,P2,3.5,11))
save('cartes/etat-biaxial.svg',sq+ar(152,65,194,65,R,3.5,11)+ar(88,65,46,65,R,3.5,11)+ar(120,33,120,5,R,3.5,11)+ar(120,97,120,125,R,3.5,11))
save('cartes/etat-pression.svg',sq+ar(200,65,155,65,B,3.5,11)+ar(40,65,85,65,B,3.5,11)+ar(120,4,120,30,B,3.5,11)+ar(120,126,120,100,B,3.5,11))
scale('echelle-contraintes-en.svg',[(l,)+x for l,x in zip(['Blood pressure','Sustained pressure on skin','Aortic wall','Achilles tendon, running','Failure of cortical bone'],v)],['10 kPa','100 kPa','1 MPa','10 MPa','100 MPa'])
# pictures of the outline slides
save('cartes/facette.svg',f'<rect x="76" y="21" width="88" height="88" fill="{L}" stroke="{N}" stroke-width="2"/><path d="M76,21L164,109" stroke="{Y}" stroke-width="4"/>'+ar(120,65,152,33,Y,3,10)+ar(120,65,170,65,G,3,10)+ar(164,65,214,65,R,3,10)+ar(76,65,26,65,R,3,10))
save('cartes/laplace.svg',ring(120,65,54,30,'#e9a08c')+''.join(ar(round(120+13*math.cos(t),1),round(65+13*math.sin(t),1),round(120+28*math.cos(t),1),round(65+28*math.sin(t),1),G,2.4,7) for t in [k*math.pi/4 for k in range(8)]))
save('cartes/essai.svg',f'<path d="M40,30V100M200,30V100" stroke="{N}" stroke-width="6"/><path d="M43,42H80C96,42 96,54 112,54H128C144,54 144,42 160,42H197V88H160C144,88 144,76 128,76H112C96,76 96,88 80,88H43Z" fill="{L}" stroke="{N}" stroke-width="2"/>'+ar(203,65,232,65,G,3.5,11)+ar(37,65,8,65,G,3.5,11))

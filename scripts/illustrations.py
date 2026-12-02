from PIL import Image,ImageDraw,ImageFont
from math import sin,cos
font='/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'
def f(n):return ImageFont.truetype(font,n)
colors=['#b35232','#906217','#405886','#824657','#567047','#826043','#377a79']
names=['PROTEIN','VITAMINS','CREATINE','PRE-WORKOUT','WELLNESS','TRAIL FOOD','HYDRATION']
for i,(c,n) in enumerate(zip(colors,names)):
 im=Image.new('RGB',(560,390),'#eae6d8');d=ImageDraw.Draw(im)
 for j in range(7):d.arc((30+j*20,-80+j*12,720+j*20,490+j*12),80,320,fill='#d6d0bc',width=2)
 d.ellipse((157,325,429,351),fill='#c6bda9')
 d.rounded_rectangle((175,77,385,335),28,fill='#e2dac4',outline='#9b9380',width=2)
 d.rounded_rectangle((185,52,375,93),9,fill='#33392d')
 for x in range(192,372,7):d.line((x,57,x,88),fill='#686953',width=2)
 d.rectangle((176,126,384,290),fill=c);d.text((193,140),'SUMMIT',font=f(33),fill='white');d.text((196,180),'P R O V I S I O N S',font=f(13),fill='white')
 d.line((196,215,362,215),fill='white');d.text((196,233),n,font=f(22),fill='white');d.text((193,301),'FIELD SERIES   /   0'+str(i+1),font=f(13),fill='#494937');im.save('public/images/'+str(i)+'.png')
# Original mountain illustration
im=Image.new('RGB',(1250,460),'#eac794');d=ImageDraw.Draw(im);d.ellipse((830,42,950,162),fill='#f8dd9d')
for j,c in enumerate(['#bda67f','#9a916c','#737e61','#4e6953','#32533f']):
 pts=[(x,round(170+j*42+sin(x/83+j)*28+cos(x/165+j)*54+abs(sin(x/67))*14)) for x in range(0,1260,5)];d.polygon(pts+[(1250,460),(0,460)],fill=c)
im.save('public/images/ridge.png')
# Each shelf has three distinct product families and three variant labels.
families=[['Whey isolate','Pea protein','Casein blend'],['Vitamin C','B12','Daily multi'],['Monohydrate','Micronized creatine','Creatine sticks'],['Training mix','Caffeine-free mix','Espresso mix'],['Greens powder','Fiber blend','Herbal tea'],['Oat bars','Trail bites','Recovery shake'],['Electrolyte sticks','Hydration tabs','Sports drink']]
variants=[['Vanilla bean|Cocoa nib|Cold brew','Oat vanilla|Dark cacao|Plain','Maple|Chocolate|Vanilla'],['Chewable orange|Plain tablet|Berry chew','Mint lozenge|Berry lozenge|Plain tablet','Citrus chew|Plain capsule|Berry chew'],['Unflavored|Lemon|Watermelon','Unflavored|Lime|Peach','Citrus|Berry|Plain'],['Sour cherry|Grape|Lime','Blood orange|Raspberry|Lemon','Mocha|Vanilla|Latte'],['Apple|Citrus|Mint','Plain|Pear|Orange','Ginger|Mint|Hibiscus'],['Cinnamon|Cocoa|Peanut','Apricot|Cherry|Coconut','Vanilla|Chocolate|Strawberry'],['Pink grapefruit|Lime|Berry','Lemon|Peach|Orange','Mango|Citrus|Watermelon']]
for i,fams in enumerate(families):
 for j,family in enumerate(fams):
  for k,variant in enumerate(variants[i][j].split('|')):
   sku='SP-'+str(1000+100*i+10*(j+1)+k)
   im=Image.open('public/images/'+str(i)+'.png');d=ImageDraw.Draw(im)
   if i==5 or (i==6 and j==0) or (i==4 and j==2):
    d.rectangle((139,69,421,336),fill='#decdb0',outline='#a29274',width=2)
    d.polygon([(139,69),(164,51),(435,51),(421,69)],fill='#eee2c8')
    d.polygon([(421,69),(435,51),(435,310),(421,336)],fill='#b5a084')
    d.rectangle((140,93,420,294),fill=colors[i])
    x=155;y=110
   else:
    d.rectangle((176,125,384,290),fill=colors[i]);x=186;y=135
   d.text((x,y),'SUMMIT',font=f(30),fill='#fff5e3')
   d.text((x,y+37),'P R O V I S I O N S',font=f(11),fill='#fff5e3')
   d.line((x,y+68,x+177,y+68),fill='#eedcc3',width=2)
   size=20
   while d.textlength(family.upper(),font=f(size))>184:size-=1
   d.text((x,y+78),family.upper(),font=f(size),fill='white')
   d.text((x,y+108),variant,font=f(16),fill='#fff2d0')
   im.save('public/images/'+sku+'.png')

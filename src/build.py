#!/usr/bin/env python3
"""Dựng index.html từ bài viết gốc (src/article.json) và dựng bản một tệp.
Chạy: python3 src/build.py            (ảnh đặt trong img/, xem img/README.txt)"""
import json,re,html,base64,os,glob
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
P=json.load(open('src/article.json')); E=html.escape
def t(i): return E(P[i],quote=False)
def p(*ii,cls=''): return ''.join(f'<p{" class="+cls if cls else ""}>{t(i)}</p>' for i in ii)
def strip(i): return re.sub(r'^Ảnh \d+:\s*','',P[i])
def cap(s):
    m=re.search(r'\s*(Ảnh|Video|Đồ họa):\s*([\w ]+)\.?$',s)
    if not m: return f'<figcaption>{E(s,quote=False)}</figcaption>'
    return f'<figcaption>{E(s[:m.start()],quote=False)} <cite>{m[1]}: {m[2]}</cite></figcaption>'
def size(f):
    try:
        from PIL import Image
        w,h=Image.open(f).size; return f' width="{w}" height="{h}"'
    except Exception: return ''
def img(name,alt,label):
    f=f'img/{name}.jpg'
    return (f'<div class="frame"><img src="{f}" alt="{E(alt)}"{size(f)} onerror="noImg(this)">'
            f'<div class="wait" aria-hidden="true"><b>{E(label)}</b><span>Chờ tệp {name}.jpg</span></div></div>')
VE=['Tổng thống Maduro bị bịt mặt, còng tay trên tàu chiến USS Iwo Jima ngày 3/1.','Tổng thống Mỹ Donald Trump theo dõi chiến dịch của quân đội từ Florida, cùng với Giám đốc CIA John Ratcliffe (trái) và Ngoại trưởng Marco Rubio (phải).','Tổng thống Maduro bị áp giải đến tòa án New York ngày 5/1.']
def fig(name,s,label='Ảnh tư liệu',cls='',alt=None):
    return f'<figure class="fig {cls}">{img(name,alt or s,label)}{cap(s)}</figure>'
def video(vid,label,s=None):
    v=f' data-video-id="{vid}"' if vid else ''
    return (f'<figure class="fig wide video"{v}><div class="player"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38"/><path d="M33 26v28l22-14z"/></svg>'
            f'<b>{label}</b><span>{"Video ID: "+vid if vid else "Khung chờ video"}</span></div>{cap(s) if s else ""}</figure>')
def gallery(ev,ids,title):
    n=len(ids)
    li=''.join(f'<li><figure class="fig">{img(f"e{ev}-{k+1}",strip(i),f"Ảnh {k+1}/{n}")}{cap(strip(i))}</figure></li>' for k,i in enumerate(ids))
    return (f'<section class="gal wide" aria-label="{title}"><header><h3>{title}</h3><span class="count" aria-live="polite">1/{n}</span>'
            f'<button type="button" data-dir="-1" aria-label="Ảnh trước">{ARW}</button><button type="button" data-dir="1" aria-label="Ảnh sau">{ARW}</button></header><ul tabindex="0">{li}</ul></section>')
ARW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>'
def poll(key,q,opts):
    return (f'<form class="poll" data-poll="{key}"><fieldset><legend>{re.sub(':$','?',t(q))}</legend>'+''.join(
      f'<label><input type="radio" name="{key}" id="{key}-{k+1}" value="{k+1}"><span>{t(o)}</span></label>' for k,o in enumerate(opts))+
      '</fieldset><p class="said" role="status">Chọn một phương án để bình chọn.</p></form>')
def graphic(name,s,title): return f'<figure class="fig wide graphic"><iframe src="graphics/{name}.html" title="{title}" scrolling="no" loading="lazy"></iframe>{cap(s)}</figure>'
def split(a,b,rev=False): return f'<div class="split{" rev" if rev else ""}"><div>{a}</div><div>{b}</div></div>'
def facts(*f): return '<ul class="facts">'+''.join(f'<li><b>{a}</b><span>{b}</span></li>' for a,b in f)+'</ul>'
def chapter(n,slug,i,fs,body,bg,src=''):
    d,h=P[i].split(': ',1)
    f=f'img/{bg}.jpg'
    return f'''
<section class="ch" id="{slug}" data-n="{n}" aria-labelledby="h{n}">
<div class="bg" aria-hidden="true"><img src="{f}" alt="" onerror="this.remove()"></div><div class="shade" aria-hidden="true"></div>
<div class="inner"><header class="hero"><div><time>{d}</time><h2 id="h{n}">{E(h,quote=False).replace(' - ',chr(160)+'- ')}</h2>{facts(*fs)}{src}</div></header>
<div class="body">{body}</div></div></section>'''
hemi='''<section class="power wide" aria-labelledby="pw"><header><h3 id="pw">Cán cân quyền lực đổi chiều</h3>
<div class="seg" role="group" aria-label="Chọn thời điểm"><button type="button" data-t="0" aria-pressed="true">Trước bầu cử</button><button type="button" data-t="1" aria-pressed="false">Sau bầu cử</button></div></header>
<div class="houses"><div data-house="s"></div><div data-house="h"></div></div>
<p class="sr">Trước bầu cử: Thượng viện Cộng hòa 53, Dân chủ 47; Hạ viện Cộng hòa 220, Dân chủ 215. Sau bầu cử: Thượng viện Cộng hòa 44, Dân chủ 56; Hạ viện Cộng hòa 175, Dân chủ 260.</p></section>'''
yt='''<figure class="fig wide yt"><div class="player"><button type="button" data-yt="3KbfTiPm2J0"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38"/><path d="M33 26v28l22-14z"/></svg><b>Phát video</b></button></div><figcaption><a href="https://www.youtube.com/watch?v=3KbfTiPm2J0" target="_blank" rel="noopener">Xem trên YouTube</a></figcaption></figure>'''
cd=t(6); m=re.match(r'(.*?)(3…2…1…)(.*)$',cd)
intro=f'''
<section class="ch intro" id="mo-dau" data-n="0" aria-labelledby="h0">
<div class="bg" aria-hidden="true"><img src="img/bg-0.jpg" alt=""></div><div class="shade" aria-hidden="true"></div>
<div class="inner"><header class="hero"><div><h1 id="h0">{t(0)}</h1><p class="lead">{t(1).replace("LEAD: ","")}</p>
<button type="button" class="hint" data-hint>Cuộn để gặp phi thuyền {ARW}</button></div></header>
<div class="body brief"><div class="say"><p class="hello">{t(3)}</p>{p(4,5)}<p class="cd">{m[1]}<b>{m[2].replace("…","… ")}</b><em>{m[3]}</em></p>
<button type="button" class="go" id="go">Khởi hành {ARW}</button></div></div></div></section>'''
c=[intro]
c.append(chapter(1,'venezuela',7,[('65 tỷ thùng','trữ lượng dầu trong thỏa thuận Mỹ công bố hồi tháng 8'),('1/6/2027','ngày hầu tòa dự kiến của ông Maduro')],
 p(8)+split(p(9),fig('e1-1',VE[0],'Ảnh 1/4'))+video('','Video mô phỏng chiến dịch đột kích')+
 '<div class="duo wide">'+''.join(fig(f'e1-{k}',VE[k-1],f'Ảnh {k}/4') for k in(2,3))+'</div>'+
 p(12,13)+split(p(14),fig('e1-4',strip(15),'Ảnh 4/4'))+p(16),'bg-1'))
c.append(chapter(2,'iran',17,[('126 USD/thùng','mức giá dầu Brent có lúc chạm tới'),('1/5','lượng dầu thô thế giới đi qua eo biển Hormuz')],
 p(18,19,20)+video('461227','Chiến hạm Mỹ phóng tên lửa hành trình',P[22])+p(23,24)+
 split(p(27,28),fig('e2-hormuz',P[25]+'.','Đồ họa'))+p(29)+gallery(2,range(31,39),'Chiến sự qua ảnh')+poll('iran-2027',40,(41,42,43)),'bg-2'))
c.append(chapter(3,'nepal',44,[('20 m','chiều cao bức tường nước'),('Hơn 5.000','người thiệt mạng'),('Hơn 84.000','người bị ảnh hưởng')],
 p(45,46)+video('461141','Thảm họa lũ quét Nepal',P[48])+p(49,50)+p(51,cls='quote')+gallery(3,range(53,59),'Thảm họa qua ảnh')+poll('khi-hau-2027',60,(61,62)),'bg-3'))
c.append(chapter(4,'bau-cu-my',63,[('56 - 44','Dân chủ - Cộng hòa tại Thượng viện'),('260 - 175','Dân chủ - Cộng hòa tại Hạ viện')],
 '<div class="duo wide">'+fig('e4-1',strip(65),'Ảnh 1/2')+fig('e4-2',strip(66),'Ảnh 2/2')+'</div>'+p(67,68,69)+hemi+yt+
 p(89)+fig('e4-cnn',P[91],'Đồ họa','wide')+p(93,94),'bg-4'))
c.append(chapter(5,'cau-crimea',95,[('6.000 tấn','khối lượng vòm thép sập xuống biển'),('19 km','chiều dài cầu Crimea'),('1.200 km','tiền tuyến gần như bế tắc')],
 p(97)+graphic('vitri','Vị trí cầu Crimea.','Đồ họa vị trí cầu Crimea')+p(98,99)+graphic('chiendich','Chiến dịch đánh sập cầu Crimea.','Đồ họa chiến dịch đánh sập cầu Crimea')+p(102,103,104)+gallery(5,range(107,115),'Cuộc chiến tầm xa qua ảnh'),'bg-5'))
end=f'''<section class="end wide" aria-labelledby="hend"><h3 id="hend" class="sr">Câu hỏi của phi thuyền</h3><div class="ask"><div class="pilot" aria-hidden="true"></div><p>{t(129)}</p></div>
<form id="cmt"><label for="cname">Tên của bạn</label><input id="cname" name="name" maxlength="60" autocomplete="nickname"><label for="ctext">Bình luận</label><textarea id="ctext" name="text" rows="4" maxlength="1000" required data-lenis-prevent></textarea>
<div class="row"><button type="submit" class="go">Gửi bình luận</button><small>Bản mô phỏng: bình luận chỉ lưu trên trình duyệt này.</small></div></form><ol id="clist" data-lenis-prevent></ol></section>
<nav class="rel wide" aria-labelledby="hrel"><h3 id="hrel">Bài viết liên quan</h3><a href="{P[131]}" target="_blank" rel="noopener">Phía sau những hình ảnh ấn tượng năm 2026</a><a href="{P[132]}" target="_blank" rel="noopener">Nhà tiên tri Nostradamus dự đoán thế giới năm 2027</a></nav>
<p class="by wide">{t(133)}</p><p class="src wide">Hình nền mở đầu là đồ họa dựng từ ảnh NASA.</p>'''
c.append(chapter(6,'thuong-dinh',115,[('3 trong 5','ghế ủy viên thường trực Hội đồng Bảo an Liên Hợp Quốc')],
 fig('e6-1',P[117],'Ảnh 1/2','wide')+p(119,120,121)+fig('e6-2',P[123],'Ảnh 2/2','wide')+p(125,126)+p(127,cls='quote')+end,'bg-6'))
marks=[('venezuela','03/01','Venezuela'),('iran','28/02','Iran'),('nepal','26/08','Nepal'),('bau-cu-my','03/11','Bầu cử Mỹ'),('cau-crimea','17/11','Cầu Crimea'),('thuong-dinh','19/11','Thượng đỉnh 3 bên')]
nav='<nav id="tl" aria-label="Dòng thời gian"><i class="fill"></i><a href="#mo-dau" class="home" aria-label="Về trang bìa"><b>2026</b></a>'+''.join(f'<a href="#{s}"><b>{d}</b><span>{n}</span></a>' for s,d,n in marks)+'</nav>'
def page(css,js): return f'''<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{t(0)}</title><meta name="description" content="{E(P[1].replace("LEAD: ",""))}">
<meta property="og:type" content="article"><meta property="og:title" content="{t(0)}"><meta property="og:locale" content="vi_VN">
<script>function noImg(i){{i.parentNode.classList.add('empty');i.remove()}}</script>
{css}</head><body><a class="skip" href="#venezuela">Tới sự kiện đầu tiên</a>
<canvas id="gl" aria-hidden="true"></canvas>
<main id="scroller"><div id="stage"><div id="track">{''.join(c)}</div></div></main>
<div id="bar" aria-hidden="true"><span></span></div>{nav}<div id="count" aria-live="assertive"></div>
<dialog id="box"><button type="button" aria-label="Đóng">×</button><img alt=""><p></p></dialog>
{js}</body></html>'''
V=['vendor/gsap.min.js','vendor/ScrollTrigger.min.js','vendor/lenis.min.js','vendor/three.min.js']; J=['src/ship-img.js','src/ship-model.js','src/ship.js','src/app.js']
open('index.html','w').write(page('<link rel="stylesheet" href="src/fonts.css"><link rel="stylesheet" href="src/style.css">',''.join(f'<script src="{s}"></script>' for s in V+J)))
def uri(f,mt): return f'data:{mt};base64,'+base64.b64encode(open(f,'rb').read()).decode()
fc=re.sub(r'\.\./fonts-meri/[\w-]+\.woff2',lambda m:uri(m[0][3:],'font/woff2'),open('src/fonts.css').read())
one=page(f'<style>{fc}\n{open("src/style.css").read()}</style>',''.join('<script>'+open(s).read().replace('</script','<\\/script')+'</script>' for s in V+J))
one=re.sub(r'src="(img/[\w-]+\.jpg)"',lambda m:f'src="{uri(m[1],"image/jpeg")}"' if os.path.exists(m[1]) else m[0],one)
one=re.sub(r'<iframe src="(graphics/\w+\.html)"',lambda m:'<iframe data-doc="'+base64.b64encode(open(m[1],'rb').read()).decode()+'"',one)
os.makedirs('dist',exist_ok=True); open('dist/6-su-kien-2026.html','w').write(one)
need=re.findall(r'src="(img/[\w-]+\.jpg)"',open('index.html').read())
miss=[f for f in need if not os.path.exists(f)]
print(f'dist {len(one)/1e6:.1f} MB; ảnh có {len(need)-len(miss)}/{len(need)}; thiếu: {" ".join(miss)}')

#!/usr/bin/env python3
"""Dựng index.html từ bài viết gốc (assets/src/article.json) và dựng bản một tệp.
Chạy: python3 assets/src/build.py     (ảnh đặt trong assets/img/)"""
import json,re,html,base64,os,glob
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))
P=json.load(open('assets/src/article.json')); E=html.escape
def t(i): return E(P[i],quote=False)
def p(*ii,cls=''): return ''.join(f'<p{" class="+cls if cls else ""}>{t(i)}</p>' for i in ii)
def quote(i,name):
    # lời nói và người nói tách riêng; dấu ngoặc kép lớn thay cho dấu ngoặc trong câu
    m=re.match(r'["“](.+?)["”],\s*(.+)$',t(i),re.S)
    return (f'<figure class="quote xl"><span class="mark" aria-hidden="true">“</span><blockquote>{m[1]}</blockquote>'
            f'<figcaption>{m[2].replace(name,f"<b>{name}</b>",1)}</figcaption></figure>')
def strip(i): return re.sub(r'^Ảnh \d+:\s*','',P[i])
def cap(s):
    if not s: return ''
    m=re.search(r'\s*(Ảnh|Video|Đồ họa):\s*([\w /]+)\.?$',s)
    if not m: return f'<figcaption>{E(s,quote=False)}</figcaption>'
    return f'<figcaption>{E(s[:m.start()],quote=False)} {m[1]}: <cite>{m[2]}</cite></figcaption>'
def size(f):
    try:
        from PIL import Image
        w,h=Image.open(f).size; return f' width="{w}" height="{h}"'
    except Exception: return ''
def img(name,alt,label):
    f=f'assets/img/{name}.jpg'
    return (f'<div class="frame"><img src="{f}" alt="{E(alt)}"{size(f)} onerror="noImg(this)">'
            f'<div class="wait" aria-hidden="true"><b>{E(label)}</b><span>Chờ tệp {name}.jpg</span></div></div>')
VE=['Tổng thống Maduro bị bịt mặt, còng tay trên tàu chiến USS Iwo Jima ngày 3/1. Ảnh: Truth Social/realDonaldTrump','Tổng thống Mỹ Donald Trump theo dõi chiến dịch của quân đội từ Florida, cùng với Giám đốc CIA John Ratcliffe (trái) và Ngoại trưởng Marco Rubio (phải). Ảnh: AP','Tổng thống Maduro bị áp giải đến tòa án New York ngày 5/1. Ảnh: Reuters','Tổng thống Mỹ Donald Trump ngày 27/10 phát biểu tại cuộc mít tinh vận động cho cuộc bầu cử giữa kỳ, phía trước tàu chở dầu Angerona, con tàu vận chuyển dầu thô từ Venezuela neo đậu tại Corpus Christi, bang Texas. Ảnh: Reuters']
def fig(name,s,label='Ảnh tư liệu',cls='',alt=None):
    return f'<figure class="fig {cls}">{img(name,alt or s,label)}{cap(s)}</figure>'
def video(vid,label,s=None,cls=''):
    # trình phát VnExpress, tỷ lệ 16:9; [articleID] do hệ thống bài viết điền
    return (f'<figure class="fig wide video {cls}"><div class="video-container"><div class="video-view"><div class="iframe-container">'
            f'<iframe data-image="1" data-status="stop" data-view="outview" class="iframe_video_block parser_player_vnexpress clearfix" id="player_{vid}_0" title="Video: {label}" '
            f'src="https://video.vnexpress.net/parser.html?id={vid}&amp;t=2&amp;ft=video&amp;si=1003159&amp;ap=0&amp;ishome=0&amp;player_id={vid}_0&amp;articleId=[articleID]" frameborder="0" allow="autoplay; fullscreen" allowfullscreen></iframe>'
            f'</div></div></div>{cap(s) if s else ""}</figure>')
def ratio(name):
    try:
        from PIL import Image
        w,h=Image.open(f'assets/img/{name}.jpg').size; return w/h
    except Exception: return 1.5
def gallery(ev,ids,title):
    # hai ảnh cạnh nhau cao bằng nhau: chia bề ngang theo tỷ lệ gốc, không cắt ảnh
    r=[ratio(f'e{ev}-{k+1}') for k in range(len(ids))]; share=lambda k: r[k]/(r[k]+(r[k^1] if k^1<len(r) else r[k]))
    n=len(ids)
    li=''.join(f'<li style="--w:{share(k):.5f}"><figure class="fig">{img(f"e{ev}-{k+1}",strip(i),f"Ảnh {k+1}/{n}")}{cap(strip(i))}</figure></li>' for k,i in enumerate(ids))
    return (f'<section class="gal wide xl" aria-label="{title}"><header><h3>{title}</h3><span class="count" aria-live="polite">1-2/{n}</span>'
            f'<button type="button" data-dir="-1" aria-label="Ảnh trước">{ARW}</button><button type="button" data-dir="1" aria-label="Ảnh sau">{ARW}</button></header><ul tabindex="0">{li}</ul></section>')
def pair(*a):
    # hai ảnh xếp ngang rộng 1100px, cao bằng nhau theo tỷ lệ gốc
    return '<div class="row wide xl">'+''.join(f'<div style="--w:{ratio(n):.5f}">{fig(n,s,f"Ảnh {k}/{len(a)}")}</div>' for k,(n,s) in enumerate(a,1))+'</div>'
ARW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>'
def graphic(name,s,title,cls=''): return f'<figure class="fig wide graphic {cls}"><iframe src="assets/graphics/{name}.html" title="{title}" scrolling="no" loading="lazy"></iframe>{cap(s)}</figure>'
def clip(name,s): return f'<figure class="fig wide graphic clip"><iframe src="assets/graphics/{name}.html" title="Video: {s}" scrolling="no" loading="lazy" allow="autoplay" sandbox="allow-scripts"></iframe>{cap(s)}</figure>'
def split(a,b,rev=False): return f'<div class="split{" rev" if rev else ""}"><div>{a}</div><div>{b}</div></div>'
def chapter(n,slug,i,body,bg):
    d,h=P[i].split(': ',1)
    f=f'assets/img/{bg}.jpg'
    return f'''
<section class="ch" id="{slug}" data-n="{n}" aria-labelledby="h{n}">
<div class="bg" aria-hidden="true"><img src="{f}" alt="" onerror="this.remove()"></div><div class="shade" aria-hidden="true"></div>
<div class="inner"><header class="hero"><div><time>{d}</time><h2 id="h{n}">{E(h,quote=False).replace(' - ',chr(160)+'- ')}</h2></div></header>
<div class="body">{body}</div></div></section>'''
hemi='''<section class="power wide xl" aria-labelledby="pw"><header><h3 id="pw">Cán cân quyền lực đổi chiều</h3>
<div class="seg" role="group" aria-label="Chọn thời điểm"><button type="button" data-t="0" aria-pressed="true">Trước bầu cử</button><button type="button" data-t="1" aria-pressed="false">Sau bầu cử</button></div></header>
<div class="houses"><div data-house="s"></div><div data-house="h"></div></div>
<p class="sr">Trước bầu cử: Thượng viện Cộng hòa 53, Dân chủ 47; Hạ viện Cộng hòa 220, Dân chủ 215. Sau bầu cử: Thượng viện Cộng hòa 44, Dân chủ 56; Hạ viện Cộng hòa 175, Dân chủ 260.</p></section>'''
cd=t(6); m=re.match(r'(.*?)(3…2…1…)(.*)$',cd)
intro=f'''
<section class="ch intro" id="mo-dau" data-n="0" aria-labelledby="h0">
<div class="bg" aria-hidden="true"><img src="assets/img/bg-0.jpg" alt=""></div><div class="shade" aria-hidden="true"></div>
<div class="inner"><header class="hero"><div><h1 id="h0">{t(0)}</h1><p class="lead">{t(1).replace("LEAD: ","")}</p>
<button type="button" class="hint" data-hint>Cuộn để gặp phi thuyền {ARW}</button></div></header>
<div class="body brief"><div class="say"><p class="hello">{t(3)}</p>{p(4,5)}<p>{m[1].strip()}</p>
<button type="button" class="go" id="go">Khởi hành {ARW}</button></div></div></div></section>'''
c=[intro]
c.append(chapter(1,'venezuela',7,
 p(8)+video('431328','Mỹ bắt Tổng thống Venezuela Nicolas Maduro','Mỹ bắt Tổng thống Venezuela Nicolas Maduro như thế nào.','tall')+split(p(9),fig('e1-1',VE[0],'Ảnh 1/4'))+
 '<div class="duo wide">'+''.join(fig(f'e1-{k}',VE[k-1],f'Ảnh {k}/4') for k in(2,3))+'</div>'+
 p(12,13)+split(p(14),fig('e1-4',VE[3],'Ảnh 4/4'))+p(16),'bg-1'))
c.append(chapter(2,'iran',17,
 p(18,19,20)+video('461227','Chiến hạm Mỹ phóng tên lửa hành trình',P[22])+p(23,24)+
 split(p(27,28),fig('e2-hormuz','','Đồ họa',alt=P[25]))+p(29)+gallery(2,range(31,39),'Chiến sự qua ảnh'),'bg-2'))
c.append(chapter(3,'nepal',44,
 p(45,46)+video('461141','Thảm họa lũ quét Nepal',P[48])+p(49,50)+quote(51,'Balendra Shah')+gallery(3,range(53,59),'Thảm họa qua ảnh'),'bg-3'))
c.append(chapter(4,'bau-cu-my',63,
 p(67,68,69)+hemi+
 p(89)+fig('e4-cnn',P[91],'Đồ họa','wide')+p(93,94)+pair(('e4-1',strip(65)),('e4-2',strip(66))),'bg-4'))
c.append(chapter(5,'cau-crimea',95,
 p(97)+graphic('vitri','Vị trí cầu Crimea.','Đồ họa vị trí cầu Crimea','map')+p(98,99)+graphic('chiendich','Chiến dịch đánh sập cầu Crimea.','Đồ họa chiến dịch đánh sập cầu Crimea','xl')+p(102,103,104)+gallery(5,range(107,115),'Chiến sự qua ảnh'),'bg-5'))
end=f'''<section class="end" aria-labelledby="hend"><h3 id="hend" class="sr">Câu hỏi của phi thuyền</h3><div class="last"><p>{t(129)}</p>
<footer class="credit"><b>{t(133)}</b><span>Đồ họa có sự hỗ trợ của AI</span></footer></div>
<div class="field" aria-hidden="true"><i class="far"></i><div class="strip"><i></i></div></div></section>'''
c.append(chapter(6,'thuong-dinh',115,
 p(119)+fig('e6-1',P[117],'Ảnh 1/2','wide')+p(120,121)+fig('e6-2',P[123],'Ảnh 2/2','wide')+p(125,126)+quote(127,'Wang Wen')+end,'bg-6'))
marks=[('venezuela','03/01','Venezuela'),('iran','28/02','Iran'),('nepal','26/08','Nepal'),('bau-cu-my','03/11','Bầu cử Mỹ'),('cau-crimea','17/11','Cầu Crimea'),('thuong-dinh','19/11','Thượng đỉnh 3 bên')]
nav='<nav id="tl" aria-label="Dòng thời gian"><i class="fill"></i><a href="#mo-dau" class="home" aria-label="Về trang bìa"><b>2026</b></a>'+''.join(f'<a href="#{s}"><b>{d}</b><span>{n}</span></a>' for s,d,n in marks)+'</nav>'
head=open('assets/src/header.html',encoding='utf8').read()
def page(css,js): return f'''<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{t(0)}</title><meta name="description" content="{E(P[1].replace("LEAD: ",""))}">
<meta property="og:type" content="article"><meta property="og:title" content="{t(0)}"><meta property="og:locale" content="vi_VN">
<script>function noImg(i){{i.parentNode.classList.add('empty');i.remove()}}</script>
{css}</head><body><a class="skip" href="#venezuela">Tới sự kiện đầu tiên</a>
{head}<canvas id="gl" aria-hidden="true"></canvas>
<main id="scroller"><div id="stage"><div id="track">{''.join(c)}</div></div></main>
<div id="bar" aria-hidden="true"><span></span></div>{nav}
<dialog id="box" tabindex="-1" aria-label="Xem ảnh chi tiết"><div class="pic"><img alt=""></div><p class="note"></p>
<div class="ctl"><button type="button" data-x aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><span class="num" aria-live="polite"></span><button type="button" data-i aria-label="Ẩn hoặc hiện chú thích" aria-pressed="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v1.5"/></svg></button><button type="button" data-p aria-label="Ảnh trước"><svg viewBox="0 0 24 24"><path d="M5 15l7-7 7 7"/></svg></button><button type="button" data-n aria-label="Ảnh sau"><svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg></button></div></dialog>
{js}</body></html>'''
V=['assets/vendor/gsap.min.js','assets/vendor/ScrollTrigger.min.js','assets/vendor/lenis.min.js','assets/vendor/three.min.js']; J=['assets/src/ship-img.js','assets/src/ship-model.js','assets/src/ship.js','assets/src/app.js']
open('index.html','w').write(page('<link rel="stylesheet" href="assets/src/fonts.css"><link rel="stylesheet" href="assets/src/style.css">',''.join(f'<script src="{s}"></script>' for s in V+J)))
def uri(f,mt): return f'data:{mt};base64,'+base64.b64encode(open(f,'rb').read()).decode()
fc=re.sub(r'\.\./fonts-meri/[\w-]+\.woff2?',lambda m:uri('assets/'+m[0][3:],'font/'+m[0].rsplit('.',1)[1]),open('assets/src/fonts.css').read())
one=page(f'<style>{fc}\n{open("assets/src/style.css").read()}</style>',''.join('<script>'+open(s).read().replace('</script','<\\/script')+'</script>' for s in V+J))
one=re.sub(r'src="(assets/img/[\w-]+\.jpg)"',lambda m:f'src="{uri(m[1],"image/jpeg")}"' if os.path.exists(m[1]) else m[0],one)
one=one.replace('assets/img/logo-vnexpress.svg',uri('assets/img/logo-vnexpress.svg','image/svg+xml'))
one=re.sub(r'<iframe src="(assets/graphics/\w+\.html)"',lambda m:'<iframe data-doc="'+base64.b64encode(open(m[1],'rb').read()).decode()+'"',one)
os.makedirs('assets/dist',exist_ok=True); open('assets/dist/6-su-kien-2026.html','w').write(one)
need=re.findall(r'src="(assets/img/[\w-]+\.jpg)"',open('index.html').read())
miss=[f for f in need if not os.path.exists(f)]
print(f'dist {len(one)/1e6:.1f} MB; ảnh có {len(need)-len(miss)}/{len(need)}; thiếu: {" ".join(miss)}')

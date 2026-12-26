"""Turns journal.md into docs/content.js and stamps the offline cache version. Run: python3 tools/build.py"""
import json,re,hashlib,pathlib
R=pathlib.Path(__file__).resolve().parent.parent
md=(R/'journal.md').read_text()
md=re.sub(r'\*Diagram:.*?(?=No quadrant)','',md,flags=re.S)
PATCH=[("plot yourself in the Mood Meter log.","plot yourself on the Today tab."),
("Type in the empty cells. To reuse a template, copy the blank table and paste it below the last one. Skip any question you don’t want to answer.","Every page can be filled in as often as you like, and each save becomes its own entry. Skip any question you don’t want to answer."),
("do the review at the end.","open the Review tab."),
("Test it against the tables above.","Test it against the word tables on the Labeling page."),
("which one from the table will you try","which of the five strategies will you try"),
("Do the same with your Mood Meter log.","Do the same with your check-ins."),
("It has its own section next.","It has its own section."),
("Start with the other person’s column.","Start with the other person’s side.")]
for a,b in PATCH:
    assert md.count(a)==1,(md.count(a),a); md=md.replace(a,b)
inl=lambda s:re.sub(r'(?<!\*)\*([^*]+)\*(?!\*)',r'<i>\1</i>',re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',s.replace('&','&amp;').replace('<','&lt;')))
plain=lambda s:s.replace('**','').replace('\\','').strip()
slug=lambda s:re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
IDS={'The RULER approach':'ruler','The Mood Meter':'meter','How to use these pages':'use','Start as an emotion scientist':'scientist','Daily pages':'daily','R: Recognizing emotion':'recognizing','U: Understanding emotion':'understanding','L: Labeling emotion':'labeling','E: Expressing emotion':'expressing','R: Regulating emotion':'regulating','The Meta-Moment':'meta-moment','The Emotionally Intelligent Blueprint':'blueprint','Home, then and now':'home','Two-week review':'review'}
LIVING={'Describe your best self','Template: a charter','Your display rules'}
secs=[];cur=dict(id='intro',title='',b=[]);secs.append(cur);h=''
def table(ls):
    rows=[[c.strip() for c in l.strip().strip('|').split('|')] for l in ls if not re.match(r'^\|[\s|:-]+\|$',l) or re.search(r'\w',l)]
    head,body=[plain(c) for c in rows[0]],rows[1:]
    w=len(head);body=[(r+['']*w)[:w] for r in body]
    if all(all(c for c in r) for r in body): return dict(t='ref',head=head,rows=[[inl(c) for c in r] for r in body])
    if h in('Mood Meter log','What the log shows'): return None
    title=re.sub('^(Reflection|Template): ','',h); kind='Reflection' if h.startswith('Reflection') else 'Template'
    f=[]
    if head[1]=='Today':
        title='Five-skill score';f=[dict(k=f'q{i}',l=plain(r[0]),t='scale') for i,r in enumerate(body[:-1])]
    elif head[0]=='Day':
        f=[dict(k='day',l='Which day is this?',t='pick',o=['1','2','3','4']),dict(k='write',l=head[1],t='long'),dict(k='q',l=head[2],t='pick',o=['red','yellow','blue','green'])]
    elif len(head)==3 and head[2]=='Your entry':
        f=[dict(k=f'q{i}',l=plain(r[0]),a=inl(r[1])) for i,r in enumerate(body)]
    elif len(head)==2 or head[1]=='Entry 1':
        f=[dict(k=f'q{i}',l=plain(r[0])) for i,r in enumerate(body)]
    else:
        f=[dict(k=f'q{i}c{j}',l=plain(r[0]),c=head[j]) for i,r in enumerate(body) for j in range(1,w)]
    title=title[0].upper()+title[1:]
    return dict(t='form',id=cur['id']+'-'+slug(title)[:40],title=title,kind=kind,living=h in LIVING,f=f)
L=md.split('\n')[1:];i=0
while i<len(L):
    l=L[i]
    if l.startswith('## '):
        t=l[3:];cur=dict(id=IDS[t],title=t,b=[]);secs.append(cur);h=''
    elif l.startswith('### '):
        h=l[4:];cur['b'].append(dict(t='h',x=h))
    elif l.startswith('|'):
        j=i
        while j<len(L) and L[j].startswith('|'): j+=1
        t=table(L[i:j]);i=j-1
        if t:
            if t['t']=='form' and cur['b'] and cur['b'][-1]['t']=='h': cur['b'].pop()
            elif t['t']=='form' and len(cur['b'])>1 and cur['b'][-2]['t']=='h': t['intro']=cur['b'].pop()['x'];cur['b'].pop()
            cur['b'].append(t)
    elif l.startswith('- '):
        if cur['b'] and cur['b'][-1]['t']=='ul': cur['b'][-1]['x'].append(inl(l[2:]))
        else: cur['b'].append(dict(t='ul',x=[inl(l[2:])]))
    elif l.strip() and l!='---': cur['b'].append(dict(t='p',x=inl(l)))
    i+=1
for s in secs:
    for n in('Mood Meter log','What the log shows'):
        for k,b in enumerate(s['b']):
            if b==dict(t='h',x=n): del s['b'][k:k+(2 if n=='Mood Meter log' else 1)];break
forms=[b for s in secs for b in s['b'] if b['t']=='form']
assert len({f['id'] for f in forms})==len(forms)
(R/'docs/content.js').write_text('// Generated from journal.md by tools/build.py\nconst CONTENT='+json.dumps(secs,ensure_ascii=False,indent=1)+';\n')
SITE='https://nithin900.github.io/feelings-journal/'
(R/'docs/reminders').mkdir(exist_ok=True)
for m in range(0,1440,15):
    t=f'{m//60:02}{m%60:02}'
    (R/f'docs/reminders/{t}.ics').write_bytes('\r\n'.join(['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Feelings journal//EN','BEGIN:VEVENT',f'UID:daily-{t}@feelings-journal','DTSTAMP:20261226T000000Z',f'DTSTART:20261226T{t}00','DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:How are you feeling?',f'DESCRIPTION:Check in: {SITE}',f'URL:{SITE}','TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:How are you feeling?','TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR','']).encode())
sw=R/'docs/sw.js'
if sw.exists():
    H=hashlib.sha1()
    for p in sorted((R/'docs').rglob('*')):
        if p.is_file() and p!=sw: H.update(p.read_bytes())
    sw.write_text(re.sub(r"const V='[^']*'",f"const V='pf-{H.hexdigest()[:10]}'",sw.read_text()))
for f in forms: print(f['id'],len(f['f']),'living' if f['living'] else '',(f.get('intro')or'')[:50])

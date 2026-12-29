#!/usr/bin/env python3
"""Build a versioned BDPM snapshot: only official fixed URLs, raw fields, no patient input."""
import csv, datetime as dt, hashlib, io, json, pathlib, re, sys, urllib.parse, urllib.request
from html.parser import HTMLParser
HOST = 'base-donnees-publique.medicaments.gouv.fr'
ROOT = 'https://' + HOST
FILES = {'CIS_bdpm.txt':12, 'CIS_COMPO_bdpm.txt':8, 'CIS_CPD_bdpm.txt':2}
MAX_BYTES = 12_000_000
class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        u = urllib.parse.urlsplit(newurl)
        if u.scheme != 'https' or u.netloc != HOST:
            raise ValueError('external redirect refused')
        return super().redirect_request(req, fp, code, msg, headers, newurl)
opener=urllib.request.build_opener(Redirect())
def fetch(path):
    with opener.open(urllib.request.Request(ROOT+path,headers={'User-Agent':'MACASANTE BDPM documentary sync/1.0'}),timeout=45) as r:
        raw=r.read(MAX_BYTES+1)
        if r.status != 200 or not 0<len(raw)<=MAX_BYTES: raise ValueError('invalid download '+path)
        return raw
class Links(HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=True); self.current=None; self.links=[]
    def handle_starttag(self,tag,attrs):
        if tag=='a': self.current=[dict(attrs).get('href',''),'']
    def handle_data(self,data):
        if self.current is not None: self.current[1]+=data+' '
    def handle_endtag(self,tag):
        if tag=='a' and self.current is not None: self.links.append(self.current); self.current=None
def official_dates(page, today):
    p=Links(); p.feed(page); out={}
    for name in FILES:
        matches=[]
        for href,label in p.links:
            if urllib.parse.urlsplit(href).path.endswith('/'+name):
                matches.extend(re.findall(r'\b\d{2}/\d{2}/\d{4}\b',label))
        dates=set(matches)
        if len(dates)!=1: raise ValueError('missing or ambiguous official file date '+name)
        d=dt.datetime.strptime(dates.pop(),'%d/%m/%Y').date()
        if not 0<=(today-d).days<=62: raise ValueError('outdated official input '+name)
        out[name]=d.isoformat()
    return out
def rows(raw, name):
    try: content=raw.decode('utf-8-sig')
    except UnicodeDecodeError: content=raw.decode('cp1252')
    result=[]
    for line in content.splitlines():
        if not line.strip(): continue
        row=line.split('\t')
        # Historical dumps may have an extra final tab, never ignore a nonempty field.
        while len(row)>FILES[name] and row[-1]=='': row.pop()
        if len(row)!=FILES[name] or not re.fullmatch(r'\d{8}',row[0]) or any(len(v)>1600 or any(ord(c)<32 for c in v) for v in row):
            raise ValueError('invalid row schema '+name)
        result.append(row)
    if len(result)<1000: raise ValueError('truncated '+name)
    return result
def build(out):
    now=dt.datetime.now(dt.timezone.utc); today=now.date()
    dates=official_dates(fetch('/telechargement').decode('utf-8'),today)
    datasets={}; sources={}
    for name in FILES:
        path='/download/file/'+name
        raw=fetch(path); data=rows(raw,name); datasets[name]=data
        sources[name]={'url':ROOT+path,'date':dates[name],'sha256':hashlib.sha256(raw).hexdigest(),'rows':len(data)}
    records={}
    for r in datasets['CIS_bdpm.txt']:
        if r[0] in records or not r[1] or not r[2]: raise ValueError('duplicate or empty CIS')
        records[r[0]]={'identity':r,'composition':[],'prescription':[]}
    if not 10000<=len(records)<=50000: raise ValueError('unexpected catalogue size')
    for file,key in [('CIS_COMPO_bdpm.txt','composition'),('CIS_CPD_bdpm.txt','prescription')]:
        for r in datasets[file]:
            if r[0] not in records: raise ValueError('orphan CIS '+file)
            # Unknown or blank nature stays raw for reconciliation, but the complete specialty is ineligible for composition answers.
            records[r[0]][key].append(r)
    print(json.dumps({'composition_quarantined':sum(any(not a[3] or a[6] not in ('SA','ST') for a in r['composition']) for r in records.values()),'nature_counts':{k:sum(a[6]==k for a in datasets['CIS_COMPO_bdpm.txt']) for k in sorted({a[6] for a in datasets['CIS_COMPO_bdpm.txt']})}}))
    if sum(bool(r['composition']) for r in records.values()) < .98*len(records): raise ValueError('composition coverage')
    if sum(bool(r['prescription']) for r in records.values()) < .5*len(records): raise ValueError('prescription coverage')
    # Re-read dates to avoid crossing a publication boundary during the download.
    if official_dates(fetch('/telechargement').decode('utf-8'),today)!=dates: raise ValueError('version changed during import')
    snapshot={'schema':1,'checkedAt':now.isoformat(),'sources':sources,'records':records}
    raw=json.dumps(snapshot,ensure_ascii=False,separators=(',',':'),sort_keys=True).encode()
    digest=hashlib.sha256(raw).hexdigest()
    out.mkdir(parents=True,exist_ok=True)
    (out/'dataset.json').write_bytes(raw)
    (out/'manifest.json').write_text(json.dumps({'schema':1,'sha256':digest,'bytes':len(raw),'count':len(records),'checkedAt':snapshot['checkedAt']},sort_keys=True),encoding='utf-8')
    print(json.dumps({'ok':True,'specialites':len(records),'sources':sources,'snapshot_sha256':digest,'checkedAt':snapshot['checkedAt']}))
if __name__=='__main__': build(pathlib.Path(sys.argv[1]))

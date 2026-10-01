import json, pathlib, re, sqlite3, sys
reference=pathlib.Path(sys.argv[1]); target=pathlib.Path(sys.argv[2])
source=(reference/'lib/data/database_helper.dart').read_text(encoding='utf-8')
fixture=json.loads(target.read_text(encoding='utf-8'))
create=re.findall(r'CREATE TABLE IF NOT EXISTS .*?\)"""',source,re.S)
create=[sql[:-3] for sql in create]
assert len(create)==4
queries={}
for name in ['getAssetOverviewSummaries','getClearedAssetSummaries']:
    fragment=source[source.index('  Future<List<Map<String, dynamic>>> '+name):]
    sql=re.search(r'rawQuery\("""(.*?)"""\)',fragment,re.S).group(1)
    for var,table in [('stockOverviewTable','stock_overview'),('buyRecordTable','buy_record'),('sellRecordTable','sell_record')]:sql=sql.replace('$'+var,table)
    queries[name]=sql
fixture['sqlSummaries']={}
for stage,tables in fixture['snapshots'].items():
    conn=sqlite3.connect(':memory:');conn.row_factory=sqlite3.Row
    for sql in create:conn.execute(sql)
    for table,rows in tables.items():
        for row in rows:
            cols=list(row);conn.execute('INSERT INTO '+table+' ('+','.join(cols)+') VALUES ('+','.join('?' for _ in cols)+')',[row[k] for k in cols])
    fixture['sqlSummaries'][stage]={name:[dict(r) for r in conn.execute(sql)] for name,sql in queries.items()}
    conn.close()
fixture['provenance']['sqliteVersion']=sqlite3.sqlite_version
fixture['sqlQueries']=queries
target.write_text(json.dumps(fixture,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Actual Flutter SQL verified on',len(fixture['snapshots']),'Dart state stages.')

// Executes extracted current Dart business blocks against a tiny in-memory SQL adapter.
// Source files are read-only. All generated harnesses/fixtures are under this project.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process');
const root=path.resolve(__dirname,'..'),ref=process.env.FLUTTER_REFERENCE||'E:/IDEA/Project/stock';
const dart=process.env.DART_EXE||'E:/Android/flutter/bin/cache/dart-sdk/bin/dart.exe';
const python=process.env.PYTHON_EXE||'C:/Users/admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe';
const read=p=>fs.readFileSync(path.join(ref,p),'utf8');
const db=read('lib/data/database_helper.dart'),ui=read('lib/page/stock_transaction_record.dart'),history=read('lib/page/stock_history_record.dart'),utils=read('lib/data/utils.dart');
function dbMethod(name){const hit=db.indexOf(name+'(');if(hit<0)throw Error('Missing '+name);const start=db.lastIndexOf('\n  Future',hit);const end=db.indexOf('\n  }',hit)+5;if(start<0||end<5)throw Error('Extraction failed '+name);return db.slice(start,end).replaceAll('sql.DatabaseExecutor','FakeDb').replaceAll('DateTime.now()','fixedNow()');}
function block(source,start,end){const a=source.indexOf(start),b=source.indexOf(end,a);if(a<0||b<0)throw Error('Business source changed: '+start);return source.slice(a,b);}
const prices=block(utils,'List<double> calculatePrices','// 查询所有股票').replaceAll('DateTime.now()','fixedNow()');
const buy=block(ui,'final buyDate = dateController.text;','await fetchDataFromDatabase();');
const params=block(ui,'annualPercentageRate =\n                    double.parse','await fetchDataFromDatabase();');
const dividend=block(ui.slice(ui.indexOf('void _showDividendDialog')),'final allRecords = await DatabaseHelper()','await fetchDataFromDatabase();');
const sell=block(ui.slice(ui.indexOf('Future<void> sellStock')),'final sellDate = sellDateText;','if (dialogContext.mounted)');
const recall=block(history,'final buyRecordId = record[\'buy_record_id\'];','await fetchDataFromDatabase();');
const methods=['touchStockOverview','_getOverviewIdByBuyRecordId','addStock','addRecordById','addSellRecord','deleteStock','getRecordByOverviewId','getBuyRecordById','getParameterByOverviewId','updateStock','updateBuyRecord','updateParameter','updateByBuyRecordId','updateResidualQuantityByBuyRecordId'].map(dbMethod).join('\n');
const fake=String.raw`
import 'dart:convert';
DateTime fixedNow()=>DateTime(2026,10,1,12);
const bool enablePriceDebugLog=false;
void debugPrint(Object? value){}
int _readInt(dynamic v)=>v is num?v.toInt():int.tryParse(v?.toString()??'')??0;
class FakeDb {
 final data=<String,List<Map<String,dynamic>>>{'stock_overview':[],'buy_record':[],'sell_record':[],'parameter_record':[]};
 final ids=<String,int>{};
 Future<int> insert(String table,Map<String,dynamic> row)async{final id=(ids[table]??0)+1;ids[table]=id;data[table]!.add({'id':id,...row});return id;}
 bool matches(Map<String,dynamic> row,String? where,List<Object?>? args){if(where==null)return true;final key=where.split(' = ')[0];final arg=args![0];return row[key].toString()==arg.toString()&&(!where.contains('AND dr = 0')||row['dr']==0);}
 Future<int> update(String table,Map<String,dynamic> fields,{String? where,List<Object?>? whereArgs})async{var count=0;for(final row in data[table]!){if(matches(row,where,whereArgs)){row.addAll(fields);count++;}}return count;}
 Future<List<Map<String,dynamic>>> query(String table,{List<String>? columns,String? where,List<Object?>? whereArgs,String? orderBy,int? limit})async{var rows=data[table]!.where((row)=>matches(row,where,whereArgs)).map((r)=>Map<String,dynamic>.from(r)).toList();if(orderBy!=null)rows.sort((a,b)=>(a[orderBy] as num).compareTo(b[orderBy] as num));if(limit!=null)rows=rows.take(limit).toList();if(columns!=null)rows=rows.map((r)=>{for(final c in columns)c:r[c]}).toList();return rows;}
 Future<T> transaction<T>(Future<T> Function(FakeDb) action)=>action(this);
}
class DatabaseHelper {
 static final instance=DatabaseHelper._();factory DatabaseHelper()=>instance;DatabaseHelper._();
 final store=FakeDb();
 final stockOverviewTable='stock_overview',buyRecordTable='buy_record',parameterRecordTable='parameter_record',sellRecordTable='sell_record';
 Future<FakeDb> getDatabase()async=>store;
 String _nowIso()=>fixedNow().toIso8601String();
`;
const tail=String.raw`
}
class Controller{String text='';}
class Widget{int overviewId=1;}
class Harness{
 final widget=Widget();final dateController=Controller(),buyPriceController=Controller(),residualQuantityController=Controller(),annualPercentageRateController=Controller(),dropStepController=Controller();
 double annualPercentageRate=.15,dropStep=.97;
`;
const main=String.raw`
}
Future<void> main()async{
 final h=Harness(),db=DatabaseHelper(),snapshots=<String,dynamic>{};
 void take(String name){snapshots[name]=jsonDecode(jsonEncode(db.store.data));}
 await db.addStock('资产A');await db.addStock('资产B');take('create');
 h.dateController.text='2026.09.01';h.buyPriceController.text='100';h.residualQuantityController.text='100';await h.buy();take('buy');
 h.dateController.text='2026.08.31';h.buyPriceController.text='80';h.residualQuantityController.text='50';await h.buy();take('multiple_buy');
 await h.sell(db.store.data['buy_record']![0],'2026.10.01','110','40');take('partial_sell');
 h.buyPriceController.text='1';await h.dividend();take('dividend');
 h.annualPercentageRateController.text='12';h.dropStepController.text='5';await h.parameters();take('parameters');
 await h.sell(db.store.data['buy_record']![1],'2026.10.01','90','50');take('one_lot_full');
 await h.sell(db.store.data['buy_record']![0],'2026.10.01','120','60');take('all_cleared');
 await h.recall(db,db.store.data['sell_record']![0]);take('rollback_older_partial_after_full');
 await h.recall(db,db.store.data['sell_record']![2]);take('rollback_full');
 await h.recall(db,db.store.data['sell_record']![1]);take('rollback_all');
 await db.updateStock(1,'资产A改名');take('rename');
 await db.updateBuyRecord(2,{'dr':1});take('delete_buy');
 await h.sell(db.store.data['buy_record']![0],'2026.10.01','130','10');await db.deleteStock('1');take('delete_asset');
 final priceCases=<String,dynamic>{};
 for(final days in [0,30,31,365,-1,-365]){final day=DateTime(2026,10,1).subtract(Duration(days:days));priceCases['$days']=calculatePrices(100,day,.15,.97);}
 priceCases['future_half_day']=calculatePrices(100,DateTime(2026,10,2),.15,.97);
 final formattedCases=<String,String>{};
 for(final value in [98.21249999999999,101.14875,1.2345,-1.2345,1.0005,-0.0001])formattedCases[''+value.toString()]=value.toStringAsFixed(3);
 print(jsonEncode({'snapshots':snapshots,'priceCases':priceCases,'formattedCases':formattedCases}));
}
`;
const generated=fake+methods+'\n'+tail.replace('}\nclass Controller','}\n'+prices+'\nclass Controller')+'\nFuture<void> buy()async{'+buy+'}\nFuture<void> parameters()async{'+params+'}\nFuture<void> dividend()async{'+dividend+'}\nFuture<void> sell(Map<String,dynamic> record,String sellDateText,String sellPriceText,String sellQuantityText)async{'+sell+'}\nFuture<void> recall(DatabaseHelper db,Map<String,dynamic> record)async{'+recall+'}\n'+main;
const harness=path.join(root,'tests/fixtures/flutter-extracted.dart');fs.mkdirSync(path.dirname(harness),{recursive:true});fs.writeFileSync(harness,generated);
const result=cp.spawnSync(dart,[harness],{cwd:root,encoding:'utf8'});if(result.status!==0){process.stderr.write(result.stderr||result.stdout);process.exit(result.status||1);}
const fixture=JSON.parse(result.stdout.trim());
fixture.sourceHashes=Object.fromEntries(['lib/data/database_helper.dart','lib/data/utils.dart','lib/page/stock_transaction_record.dart','lib/page/stock_history_record.dart','lib/main.dart'].map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(path.join(ref,p))).digest('hex')]));
fixture.provenance={dartVersion:cp.execFileSync(dart,['--version'],{encoding:'utf8'}).trim(),reference:ref,clock:'2026-10-01T12:00:00 local',method:'Extracted Dart business blocks + extracted DatabaseHelper methods; SQL adapter mocked. Actual aggregate SQL separately executed by Python SQLite.'};
const output=path.join(root,'tests/fixtures/flutter-expected.json');fs.writeFileSync(output,JSON.stringify(fixture,null,2)+'\n');
const sql=cp.spawnSync(python,[path.join(root,'tools/sql-oracle.py'),ref,output],{cwd:root,encoding:'utf8'});if(sql.status!==0){process.stderr.write(sql.stderr||sql.stdout);process.exit(sql.status||1);}process.stdout.write(sql.stdout);console.log('Dart oracle generated:',Object.keys(fixture.snapshots).length,'state stages,',Object.keys(fixture.priceCases).length,'price cases.');

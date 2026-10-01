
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

  Future<void> touchStockOverview(int overviewId) async {
    if (overviewId <= 0) {
      return;
    }
    final db = await getDatabase();
    await db.update(
      stockOverviewTable,
      {'updated_at': _nowIso()},
      where: 'id = ?',
      whereArgs: [overviewId],
    );
  }


  Future<int?> _getOverviewIdByBuyRecordId(
      FakeDb db, int buyRecordId) async {
    final rows = await db.query(
      buyRecordTable,
      columns: ['overview_id'],
      where: 'id = ?',
      whereArgs: [buyRecordId],
      limit: 1,
    );
    if (rows.isEmpty) {
      return null;
    }
    return _readInt(rows.first['overview_id']);
  }


  Future<void> addStock(String stockName) async {
    final db = await getDatabase();
    final now = _nowIso();
    final id = await db.insert(stockOverviewTable, {
      'stock_name': stockName,
      'dr': 0,
      'archived': 0,
      'created_at': now,
      'updated_at': now,
    });

    await db.insert(parameterRecordTable, {
      'overview_id': id,
      'annual_percentage_rate': 0.15,
      'drop_step': 0.97,
      'dr': 0,
      'created_at': now,
      'updated_at': now,
    });
  }


  Future<void> addRecordById(
    int overviewId,
    String buyDateString,
    double buyPrice,
    double sellPrice,
    int residualQuantity,
    double nextBuyPrice,
  ) async {
    final db = await getDatabase();
    final now = _nowIso();
    await db.insert(buyRecordTable, {
      'overview_id': overviewId,
      'buy_date': buyDateString,
      'buy_price': buyPrice,
      'sell_price': sellPrice,
      'residual_quantity': residualQuantity,
      'next_buy_price': nextBuyPrice,
      'dr': 0,
      'created_at': now,
      'updated_at': now,
    });
    await touchStockOverview(overviewId);
  }


  Future<void> addSellRecord(int overviewId, int buyRecordId, String sellDate,
      double buyPrice, double sellPrice, int sellQuantity) async {
    final db = await getDatabase();
    final now = _nowIso();
    await db.insert(sellRecordTable, {
      'overview_id': overviewId,
      'buy_record_id': buyRecordId,
      'sell_date': sellDate,
      'buy_price': buyPrice,
      'sell_price': sellPrice,
      'sell_quantity': sellQuantity,
      'dr': 0,
      'created_at': now,
      'updated_at': now,
    });
    await touchStockOverview(overviewId);
  }


  Future<void> deleteStock(String id) async {
    final db = await getDatabase();
    final now = _nowIso();
    await db.transaction((txn) async {
      await txn.update(
        stockOverviewTable,
        {'dr': 1, 'updated_at': now},
        where: 'id = ?',
        whereArgs: [id],
      );

      await txn.update(
        buyRecordTable,
        {'dr': 1, 'updated_at': now},
        where: 'overview_id = ?',
        whereArgs: [id],
      );

      await txn.update(
        parameterRecordTable,
        {'dr': 1, 'updated_at': now},
        where: 'overview_id = ?',
        whereArgs: [id],
      );
    });
  }


  Future<List<Map<String, dynamic>>> getRecordByOverviewId(
      int overviewId) async {
    final db = await getDatabase();
    return await db.query(
      buyRecordTable,
      where: 'overview_id = ? AND dr = 0',
      whereArgs: [overviewId],
      orderBy: 'next_buy_price',
    );
  }


  Future<List<Map<String, dynamic>>> getBuyRecordById(int buyRecordId) async {
    final db = await getDatabase();
    return await db.query(
      buyRecordTable,
      where: 'id = ?',
      whereArgs: [buyRecordId],
    );
  }


  Future<List<Map<String, dynamic>>> getParameterByOverviewId(
      int overviewId) async {
    final db = await getDatabase();
    return await db.query(
      parameterRecordTable,
      where: 'overview_id = ? AND dr = 0',
      whereArgs: [overviewId],
    );
  }


  Future<void> updateStock(int id, String newStockName) async {
    final db = await getDatabase();
    await db.update(
      stockOverviewTable,
      {'stock_name': newStockName, 'updated_at': _nowIso()},
      where: 'id = ?',
      whereArgs: [id],
    );
  }


  Future<void> updateBuyRecord(
      int id, Map<String, dynamic> updatedFields) async {
    final db = await getDatabase();
    final fields = Map<String, dynamic>.from(updatedFields);
    fields['updated_at'] = _nowIso();
    final overviewId = await _getOverviewIdByBuyRecordId(db, id);
    await db.update(
      buyRecordTable,
      fields,
      where: 'id = ?',
      whereArgs: [id],
    );
    if (overviewId != null) {
      await touchStockOverview(overviewId);
    }
  }


  Future<void> updateParameter(
      int overviewId, Map<String, dynamic> updatedFields) async {
    final db = await getDatabase();
    final fields = Map<String, dynamic>.from(updatedFields);
    fields['updated_at'] = _nowIso();
    await db.update(
      parameterRecordTable,
      fields,
      where: 'overview_id = ?',
      whereArgs: [overviewId],
    );
    await touchStockOverview(overviewId);
  }


  Future<void> updateByBuyRecordId(
      int buyRecordId, int sellQuantity, int sellRecordId) async {
    final db = await getDatabase();
    final now = _nowIso();
    int? overviewId;
    await db.transaction((txn) async {
      overviewId = await _getOverviewIdByBuyRecordId(txn, buyRecordId);
      await txn.update(
        buyRecordTable,
        {'dr': 0, 'residual_quantity': sellQuantity, 'updated_at': now},
        where: 'id = ?',
        whereArgs: [buyRecordId],
      );

      await txn.update(
        sellRecordTable,
        {'dr': 1, 'updated_at': now},
        where: 'id = ?',
        whereArgs: [sellRecordId],
      );

      if (overviewId != null) {
        await txn.update(
          stockOverviewTable,
          {'updated_at': now},
          where: 'id = ?',
          whereArgs: [overviewId],
        );
      }
    });
  }


  Future<void> updateResidualQuantityByBuyRecordId(int buyRecordId,
      int residualQuantity, int sellQuantity, int sellRecordId) async {
    final db = await getDatabase();
    final now = _nowIso();
    int? overviewId;
    await db.transaction((txn) async {
      overviewId = await _getOverviewIdByBuyRecordId(txn, buyRecordId);
      await txn.update(
        buyRecordTable,
        {
          'residual_quantity': residualQuantity + sellQuantity,
          'updated_at': now,
        },
        where: 'id = ?',
        whereArgs: [buyRecordId],
      );

      await txn.update(
        sellRecordTable,
        {'dr': 1, 'updated_at': now},
        where: 'id = ?',
        whereArgs: [sellRecordId],
      );

      if (overviewId != null) {
        await txn.update(
          stockOverviewTable,
          {'updated_at': now},
          where: 'id = ?',
          whereArgs: [overviewId],
        );
      }
    });
  }


}
List<double> calculatePrices(double buyPrice, DateTime buyDate,
    double annualPercentageRate, double dropStep) {
  // 获取当前本机时间
  DateTime currentDate = fixedNow();

  // 计算时间差（以天为单位）
  int daysDifference = currentDate.difference(buyDate).inDays;
  if (enablePriceDebugLog) {
    debugPrint('[currentDate] $currentDate');
    debugPrint('[daysDifference] $daysDifference');
  }

  double sellPrice;
  double nextBuyPrice;

  if (daysDifference >= 0 && daysDifference <= 30) {
    sellPrice = (1 + annualPercentageRate / 12) * buyPrice;
  } else {
    sellPrice =
        (1 + daysDifference / 365 * annualPercentageRate) * buyPrice.toDouble();
  }

  // 计算 nextBuyPrice
  nextBuyPrice = dropStep * sellPrice;

  // 返回结果
  return [sellPrice, nextBuyPrice];
}


class Controller{String text='';}
class Widget{int overviewId=1;}
class Harness{
 final widget=Widget();final dateController=Controller(),buyPriceController=Controller(),residualQuantityController=Controller(),annualPercentageRateController=Controller(),dropStepController=Controller();
 double annualPercentageRate=.15,dropStep=.97;

Future<void> buy()async{final buyDate = dateController.text;
                final buyPrice = double.parse(buyPriceController.text);
                final residualQuantity =
                    int.parse(residualQuantityController.text);
                final db = DatabaseHelper();
                final parameter =
                    await db.getParameterByOverviewId(widget.overviewId);
                if (parameter.isNotEmpty) {
                  annualPercentageRate = parameter[0]['annual_percentage_rate'];
                  dropStep = parameter[0]['drop_step'];
                }

                final prices = calculatePrices(
                  buyPrice,
                  DateTime.parse(buyDate.replaceAll('.', '-')),
                  annualPercentageRate,
                  dropStep,
                );

                await db.addRecordById(
                  widget.overviewId,
                  buyDate,
                  buyPrice,
                  prices[0],
                  residualQuantity,
                  prices[1],
                );

                }
Future<void> parameters()async{annualPercentageRate =
                    double.parse(annualPercentageRateController.text) / 100;
                dropStep = 1 - double.parse(dropStepController.text) / 100;

                await DatabaseHelper().updateParameter(widget.overviewId, {
                  'annual_percentage_rate': annualPercentageRate,
                  'drop_step': dropStep,
                });

                final allRecords = await DatabaseHelper()
                    .getRecordByOverviewId(widget.overviewId);
                for (final record in allRecords) {
                  final prices = calculatePrices(
                    record['buy_price'],
                    DateTime.parse(record['buy_date'].replaceAll('.', '-')),
                    annualPercentageRate,
                    dropStep,
                  );
                  await DatabaseHelper().updateBuyRecord(
                    record['id'],
                    {'sell_price': prices[0], 'next_buy_price': prices[1]},
                  );
                }

                }
Future<void> dividend()async{final allRecords = await DatabaseHelper()
                    .getRecordByOverviewId(widget.overviewId);
                final dividendPricePerTenShares =
                    double.parse(buyPriceController.text);

                for (final record in allRecords) {
                  final buyPrice =
                      record['buy_price'] - dividendPricePerTenShares / 10;
                  final prices = calculatePrices(
                    buyPrice,
                    DateTime.parse(record['buy_date'].replaceAll('.', '-')),
                    annualPercentageRate,
                    dropStep,
                  );
                  await DatabaseHelper().updateBuyRecord(record['id'], {
                    'sell_price': prices[0],
                    'next_buy_price': prices[1],
                    'buy_price': buyPrice,
                  });
                }

                }
Future<void> sell(Map<String,dynamic> record,String sellDateText,String sellPriceText,String sellQuantityText)async{final sellDate = sellDateText;
    final sellPrice = double.parse(sellPriceText);
    final sellQuantity = int.parse(sellQuantityText);
    final residualQuantity = record['residual_quantity'] - sellQuantity;
    if (residualQuantity == 0) {
      await DatabaseHelper().updateBuyRecord(record['id'], {'dr': 1});
    }
    await DatabaseHelper().addSellRecord(
      widget.overviewId,
      record['id'],
      sellDate,
      record['buy_price'],
      sellPrice,
      sellQuantity,
    );
    await DatabaseHelper()
        .updateBuyRecord(record['id'], {'residual_quantity': residualQuantity});
    }
Future<void> recall(DatabaseHelper db,Map<String,dynamic> record)async{final buyRecordId = record['buy_record_id'];
    final buyRecord = await db.getBuyRecordById(buyRecordId);
    if (buyRecord.isEmpty) {
      return;
    }

    final dr = buyRecord[0]['dr'];
    final residualQuantity = buyRecord[0]['residual_quantity'];
    final sellQuantity = record['sell_quantity'];
    final sellRecordId = record['id'];

    if (dr == 1) {
      await db.updateByBuyRecordId(buyRecordId, sellQuantity, sellRecordId);
    } else {
      await db.updateResidualQuantityByBuyRecordId(
        buyRecordId,
        residualQuantity,
        sellQuantity,
        sellRecordId,
      );
    }
    }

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

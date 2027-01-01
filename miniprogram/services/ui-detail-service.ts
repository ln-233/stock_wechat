import { AssetService } from './asset-service';
import { cloneState } from '../models/state';
import { recalculate } from '../domain/operations';
import { buyRecords } from '../domain/queries';
import { detailView } from '../view-model/detail';
import { operationForm, OperationKind, OperationForm, formNumber } from '../ui-adapter/operation-form';
import { priceText } from '../utils/format';
import { validateInputDate } from '../utils/date';

export class UiDetailService {
  constructor(private readonly assets: AssetService, private readonly clock: () => Date = () => new Date()) {}
  read(id: number) { return detailView(this.assets.getState(), id); }
  enter(id: number) {
    const state = this.assets.getState(); detailView(state,id);
    const now = this.clock(), candidate = cloneState(state);
    recalculate(candidate,id,now,true);
    if (JSON.stringify(candidate) !== JSON.stringify(state)) this.assets.repository.transaction(s => {
      detailView(s,id); recalculate(s,id,now,true);
    });
    return this.read(id);
  }
  private buy(id: number, buyId: number) {
    const state = this.assets.getState(); detailView(state,id);
    const buy = buyRecords(state,id).find(b => b.id === buyId);
    if (!buy) throw new Error('持仓记录不存在或已隐藏，请刷新');
    return buy;
  }
  form(id: number, kind: OperationKind, buyId = 0) {
    const view = this.read(id);
    const buy = kind === 'sell' ? this.buy(id,buyId) : undefined;
    return operationForm(kind,this.clock(),{annual:view.annualInput,drop:view.dropInput,
      buyId:buy?.id,sellPrice:buy ? priceText(buy.sellPrice) : '',remaining:buy?.residualQuantity});
  }
  save(id: number, form: OperationForm) {
    this.read(id);
    const v = form.values;
    if (form.kind === 'buy') this.assets.addBuy(id,v.date,formNumber(v.price,'买入价格'),formNumber(v.quantity,'买入数量',true));
    else if (form.kind === 'sell') {
      this.buy(id,form.buyId);
      this.assets.sell(form.buyId,v.date,formNumber(v.price,'卖出价格'),formNumber(v.quantity,'卖出数量',true));
    } else if (form.kind === 'dividend') {
      validateInputDate(v.date,this.clock()); // Flutter picker has a date, but the dividend command never stores it.
      this.assets.applyDividend(id,formNumber(v.perTen,'每十份分红价格'));
    } else if (form.kind === 'parameters') this.assets.updateParameters(id,formNumber(v.annual,'年化收益率'),formNumber(v.drop,'下跌台阶'));
    else throw new Error('未知操作');
  }
  removeBuy(id: number, buyId: number) { this.buy(id,buyId); this.assets.deleteBuy(buyId); }
}

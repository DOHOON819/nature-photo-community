export const normalizeCommentCount=value=>Number.isSafeInteger(value)&&value>=0?value:null;

// Loaded pages are authoritative; a partial thread is a lower bound, not a total.
export function commentCountText(total,state,locale='en'){
 const count=state?.loaded?state.items.length:normalizeCommentCount(total);
 return count===null?null:new Intl.NumberFormat(locale).format(count)+(state?.loaded&&state.more?'+':'');
}

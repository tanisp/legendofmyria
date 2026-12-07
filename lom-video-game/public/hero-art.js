// Register shipped variants by hero ID with paths under /art or /assets.
const variants = {
  wide: {},
  portrait: {}
};

export function heroArt(id,variant) {
  const base='/assets/hero/'+id;
  return {
    base,
    preferred:variant?'/assets/hero-'+variant+'/'+id:base,
    shipped:variants[variant]?.[id]??base
  };
}

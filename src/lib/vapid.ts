/**
 * Chave pública VAPID do Web Push. É pública por natureza (vai para o
 * browser), por isso fica no código — as NEXT_PUBLIC_* são embutidas no
 * build e o build do Workers não tem .env. A privada correspondente é o
 * Secret VAPID_PRIVATE_KEY (o mesmo nos dois Workers).
 */
export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  || 'BFj5ga0jalI_59BqqZftRNuoZFbf07oSIM5mcEoX_BIzDH_Zb-pFj1jrTLBBbnBBZpWvY4ru5U5r2wMShnl_Q1I';

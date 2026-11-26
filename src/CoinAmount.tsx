import {homeAssets} from './home-assets';
import type {ReactNode} from 'react';
import './CoinAmount.css';

export default function CoinAmount({value,className='',label='Coin'}:{value:ReactNode;className?:string;label?:string}){
 return <span className={`coin-amount ${className}`.trim()}><img src={homeAssets.coin} alt="" aria-hidden="true"/><strong>{value}</strong><span>{label}</span></span>;
}

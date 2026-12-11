'use client';
import type {Locale} from '../drafts';
import ReviewHub from '../review-hub';
export default function PresentationKit({locale='fr'}:{locale?:Locale}){return <ReviewHub locale={locale}/>;}

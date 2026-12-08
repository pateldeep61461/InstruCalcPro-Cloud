import React from 'react';
import { Screen, Header, CalcRow } from '../components/ui';
import { CALCULATORS, CATEGORIES } from '../calculators';

const REPORT = { title: 'Calibration Report', desc: 'Instrument calibration certificate — export PDF + Excel', icon: 'file-document-edit-outline' };

export default function CategoryScreen({ id, nav }) {
  const cat = CATEGORIES.find((c) => c.id === id);
  return (
    <Screen header={<Header title={cat.title} onBack={nav.pop} />}>
      {id === 'calibration' ? <CalcRow calc={REPORT} onPress={() => nav.push('Report')} /> : null}
      {CALCULATORS.filter((c) => c.category === id).map((c) => <CalcRow key={c.id} calc={c} onPress={() => nav.push('Calculator', { id: c.id })} />)}
    </Screen>
  );
}

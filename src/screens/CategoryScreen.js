import React from 'react';
import { Screen, Header, CalcRow } from '../components/ui';
import { CALCULATORS, CATEGORIES } from '../calculators';

export default function CategoryScreen({ id, nav }) {
  const cat = CATEGORIES.find((c) => c.id === id);
  return (
    <Screen header={<Header title={cat.title} onBack={nav.pop} />}>
      {CALCULATORS.filter((c) => c.category === id).map((c) => <CalcRow key={c.id} calc={c} onPress={() => nav.push('Calculator', { id: c.id })} />)}
    </Screen>
  );
}

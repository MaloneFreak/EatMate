import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FoodIndex } from '../domain/foodIndex';
import { FoodInput } from './FoodInput';

const index = new FoodIndex();

function setup() {
  const onAdd = vi.fn();
  render(<FoodInput index={index} usage={new Map()} onAdd={onAdd} />);
  return { onAdd, input: screen.getByRole('combobox', { name: 'O que você comeu?' }) };
}

describe('FoodInput', () => {
  it('separa uma frase inteira em itens ao apertar Enter', async () => {
    const { onAdd, input } = setup();
    await userEvent.type(input, 'tomei café e comi 2 torradas{Enter}');
    expect(onAdd).toHaveBeenCalledWith([
      { name: 'Café', foodId: 'cafe' },
      { name: 'Torrada', foodId: 'torrada', quantity: '2' },
    ]);
    expect(input).toHaveValue('');
  });

  it('sugere alimentos enquanto digita e mantém a quantidade', async () => {
    const { onAdd, input } = setup();
    await userEvent.type(input, 'arroz, 2 fatias de pão inte');
    await userEvent.click(await screen.findByRole('option', { name: /Pão integral/ }));
    expect(onAdd).toHaveBeenCalledWith([
      { name: 'Arroz', foodId: 'arroz' },
      { name: 'Pão integral', foodId: 'pao_integral', quantity: '2 fatias' },
    ]);
  });

  it('sugere e entende palavras com erros de escrita', async () => {
    const { onAdd, input } = setup();
    await userEvent.type(input, 'macarao');
    expect(await screen.findAllByRole('option')).not.toHaveLength(0);
    expect(screen.getAllByRole('option')[0]).toHaveTextContent('Macarrão');
    await userEvent.type(input, '{Enter}');
    expect(onAdd).toHaveBeenCalledWith([
      { name: 'Macarrão', foodId: 'macarrao', typed: 'macarao' },
    ]);
  });

  it('não sugere nem adiciona o que a pessoa disse que não comeu', async () => {
    const { onAdd, input } = setup();
    await userEvent.type(input, 'não comi arr');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    await userEvent.type(input, 'oz{Enter}');
    expect(onAdd).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Entendi que você não comeu isso');

    // O texto continua no campo, para completar com o que foi comido.
    await userEvent.type(input, ', só sala');
    await userEvent.click((await screen.findAllByRole('option'))[0]!);
    expect(onAdd).toHaveBeenCalledWith([{ name: 'Salada', foodId: 'salada' }]);
  });

  it('avisa quando não encontra alimentos', async () => {
    const { onAdd, input } = setup();
    await userEvent.type(input, 'almoço{Enter}');
    expect(onAdd).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Não encontrei nenhum alimento');
  });

  it('Enter escolhe a sugestão só quando ela foi marcada pelas setas', async () => {
    const { onAdd, input } = setup();
    await userEvent.type(input, 'pão inte');
    // A lista pode abrir embaixo do mouse parado: passar por cima não é escolher.
    await userEvent.hover(await screen.findByRole('option', { name: /Pão integral/ }));
    await userEvent.type(input, 'gral{Enter}');
    expect(onAdd).toHaveBeenLastCalledWith([{ name: 'Pão integral', foodId: 'pao_integral' }]);

    await userEvent.type(input, 'pao{ArrowDown}{Enter}');
    expect(onAdd).toHaveBeenCalledTimes(2);
    expect(onAdd.mock.lastCall?.[0]).toHaveLength(1);
  });
});

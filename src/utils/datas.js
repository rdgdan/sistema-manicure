// Chave do dia no fuso local. toISOString() usa UTC e, no Brasil, joga horários da noite para o dia seguinte.
export const chaveDia = (data) => {
  const d = (n) => String(n).padStart(2, '0');
  return `${data.getFullYear()}-${d(data.getMonth() + 1)}-${d(data.getDate())}`;
};

// Agendamento que se sobrepõe ao intervalo [inicio, fim), ignorando o que está sendo editado.
export const buscarConflito = (agendamentos, inicio, fim, ignorarId) =>
  agendamentos.find((a) => a.id !== ignorarId && inicio < a.end && fim > a.start) || null;

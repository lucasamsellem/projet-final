import dayjs from 'dayjs';

export const formatDate = (dateStr) => {
  const d = dayjs(dateStr);
  return d.isValid() ? d.format('DD/MM/YYYY') : 'Date invalide';
};

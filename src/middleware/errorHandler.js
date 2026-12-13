import multer from 'multer';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Размер файла превышает 2 МБ' });
    }
    return res.status(400).json({ message: `Ошибка загрузки файла: ${err.message}` });
  }

  const status = err.statusCode || err.status || 500;
  const message = status >= 500 ? 'Внутренняя ошибка сервера' : err.message;
  return res.status(status).json({ message });
}
// Placeholder handler used by modules that are not implemented yet.
export const moduleStatus = (moduleName) => (req, res) => {
  res.status(200).json({
    success: true,
    module: moduleName,
    message: `${moduleName} module is ready for future implementation.`,
  });
};
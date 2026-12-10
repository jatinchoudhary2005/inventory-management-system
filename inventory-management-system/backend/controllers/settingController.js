const Setting = require('../models/Setting');
const { asyncHandler, sendSuccess } = require('../utils/helpers');

const getOrCreate = async () => {
  let setting = await Setting.findOne({ key: 'default' });
  if (!setting) setting = await Setting.create({ key: 'default' });
  return setting;
};

// GET /api/settings
exports.getSettings = asyncHandler(async (req, res) => {
  sendSuccess(res, await getOrCreate());
});

// PUT /api/settings
exports.updateSettings = asyncHandler(async (req, res) => {
  const setting = await getOrCreate();
  const body = { ...req.body };
  delete body.key;
  setting.set(body);
  await setting.save();
  sendSuccess(res, setting, 'Settings saved successfully');
});

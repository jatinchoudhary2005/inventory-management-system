const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { asyncHandler, getPagination, paginationMeta, sendSuccess } = require('../utils/helpers');

// GET /api/notifications?unread=true&page=&limit=  (also returns unreadCount for the navbar badge)
exports.getNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20);
  const filter = {};
  if (req.query.unread === 'true') filter.isRead = false;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ isRead: false }),
  ]);
  sendSuccess(res, items, 'Notifications fetched', 200, { unreadCount, pagination: paginationMeta(page, limit, total) });
});

// PUT /api/notifications/:id/read
exports.markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findByIdAndUpdate(req.params.id, { isRead: true }, { new: true });
  if (!n) throw new ApiError(404, 'Notification not found');
  sendSuccess(res, n, 'Marked as read');
});

// PUT /api/notifications/read-all
exports.markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ isRead: false }, { isRead: true });
  sendSuccess(res, null, 'All notifications marked as read');
});

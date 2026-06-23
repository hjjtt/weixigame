/**
 * adminOperate — 管理员操作（角色授予/撤销）
 *
 * 入参：
 *   {
 *     action: 'grant' | 'revoke',
 *     targetOpenid?: string,   // 目标用户 openid（grant/revoke 必填）
 *     role?: number            // 1=超管 2=运营 3=客服 4=审计，默认 1
 *   }
 *
 * 安全：仅当前已是管理员的用户可调用
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, CODE } = require('./common/wx-utils');
const { requireOpenid, isAdmin } = require('./common/auth');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);

  const callerIsAdmin = await isAdmin(openid);
  if (!callerIsAdmin) {
    return fail(CODE.FORBIDDEN, '仅管理员可执行此操作');
  }

  const { action, targetOpenid, role = 1 } = event;

  if (action === 'grant') {
    if (!targetOpenid) return fail(CODE.PARAM_MISSING, '缺少 targetOpenid');

    const existing = await db.collection('admins')
      .where({ _openid: targetOpenid })
      .limit(1)
      .get();

    if (existing.data && existing.data.length) {
      await db.collection('admins').doc(existing.data[0]._id).update({
        data: { role: Number(role) || 1, status: 1, updateTime: Date.now() }
      });
    } else {
      await db.collection('admins').add({
        data: {
          _openid: targetOpenid,
          role: Number(role) || 1,
          status: 1,
          createTime: Date.now(),
          updateTime: Date.now()
        }
      });
    }

    await db.collection('_audit_logs').add({
      data: {
        operatorId: openid,
        operatorRole: 'admin',
        action: 'admin.grant',
        targetType: 'admins',
        targetId: targetOpenid,
        payload: { role },
        createTime: Date.now()
      }
    });

    return ok({ granted: true, targetOpenid });
  }

  if (action === 'revoke') {
    if (!targetOpenid) return fail(CODE.PARAM_MISSING, '缺少 targetOpenid');

    await db.collection('admins')
      .where({ _openid: targetOpenid })
      .update({ data: { status: 2, updateTime: Date.now() } });

    await db.collection('_audit_logs').add({
      data: {
        operatorId: openid,
        operatorRole: 'admin',
        action: 'admin.revoke',
        targetType: 'admins',
        targetId: targetOpenid,
        createTime: Date.now()
      }
    });

    return ok({ revoked: true, targetOpenid });
  }

  return fail(CODE.PARAM_MISSING, '不支持的 action: ' + action);
});

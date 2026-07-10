"""2026-07-10 Track 4 path-redact 行为守护。

目的：固化 server/server_inference.py 6 个路径默认值的脱敏契约，防止未来
有人重新引入真实用户名路径（LUO_Zheng / LU0_Zheng 字面量）。

测试策略：
1. 在测试隔离目录创建临时 fixture 文件，故意写入 LUO_Zheng 字面量
2. 走 helper 函数 assert_no_personal_path_literals(file_path) 扫描该文件
3. helper 必须报警（含特定子串 "LUO_Zheng"）并通过抛 AssertionError 失败
4. 跑完后清理临时 fixture（用 mavis-trash 走回收站，不走 os.remove）

负向断言：assert_no_personal_path_literals 对干净文件应该通过。
正向断言：assert_no_personal_path_literals 对污染文件应该抛出 AssertionError。
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
SERVER_INFERENCE = PROJECT_ROOT / "server" / "server_inference.py"
BACKEND_STATE_TEST = PROJECT_ROOT / "tests" / "backendState.test.py"

# 待守护的关键字（personal directory path literals）。
FORBIDDEN_LITERALS = (
    "LUO_Zheng",  # 真实用户名（2026-07-09 audit 标记）
    "LU0_Zheng",  # 拼写 typo 变体（同一字段不同写法）
)


def assert_no_personal_path_literals(file_path: Path) -> None:
  """扫描 file_path 是否包含任何 FORBIDDEN_LITERALS 字面量。

  若包含则抛 AssertionError。这是 path-redact 守护的核心 helper，
  用于在 CI / 静态检查阶段阻止 personal directory 路径泄露回源码。
  """
  content = file_path.read_text(encoding="utf-8")
  for literal in FORBIDDEN_LITERALS:
    if literal in content:
      raise AssertionError(
        f"{file_path} contains forbidden literal '{literal}' "
        f"(personal directory path leak)"
      )


class TestPathRedactSourceGrep(unittest.TestCase):
  """server/server_inference.py + tests/backendState.test.py 当前状态必须无 PII 字面量。"""

  def test_server_inference_source_has_no_luozheng(self) -> None:
    self.assertTrue(
      SERVER_INFERENCE.exists(),
      f"{SERVER_INFERENCE} should exist for path-redact source-grep"
    )
    assert_no_personal_path_literals(SERVER_INFERENCE)

  def test_backend_state_test_has_no_luozheng(self) -> None:
    self.assertTrue(
      BACKEND_STATE_TEST.exists(),
      f"{BACKEND_STATE_TEST} should exist for path-redact source-grep"
    )
    assert_no_personal_path_literals(BACKEND_STATE_TEST)


class TestPathRedactHelper(unittest.TestCase):
  """assert_no_personal_path_literals helper 自身的语义契约。"""

  def setUp(self) -> None:
    # 把临时 fixture 放在 .test-output/ 下，避免污染仓库根目录。
    base = PROJECT_ROOT / ".test-output" / "path-redact-helper-fixtures"
    base.mkdir(parents=True, exist_ok=True)
    self.fixture_dir = base
    self.created_files: list[Path] = []

  def tearDown(self) -> None:
    # 清理临时文件：优先 mavis-trash 走回收站；不可用时退回 shutil.rmtree。
    for path in self.created_files:
      if not path.exists():
        continue
      try:
        result = subprocess.run(
          ["mavis-trash", str(path)],
          capture_output=True,
          text=True,
          timeout=10,
        )
        if result.returncode != 0:
          # mavis-trash 不可用时退回 rmtree
          if path.is_dir():
            shutil.rmtree(path, ignore_errors=True)
          else:
            path.unlink(missing_ok=True)
      except FileNotFoundError:
        # mavis-trash CLI 不在 PATH 上，回退到普通删除
        if path.is_dir():
          shutil.rmtree(path, ignore_errors=True)
        else:
          path.unlink(missing_ok=True)

  def _make_fixture(self, name: str, content: str) -> Path:
    path = self.fixture_dir / name
    path.write_text(content, encoding="utf-8")
    self.created_files.append(path)
    return path

  def test_clean_file_passes_helper(self) -> None:
    """干净文件（含 LUO_Zheng / LU0_Zheng 字面量之外的内容）必须通过 helper。"""
    fixture = self._make_fixture(
      "clean.py",
      "#!/usr/bin/env python3\n"
      "# placeholder constant\n"
      "_REDACTED = '<需通过环境变量 SEGMENTATION_SERVER_{KEY} 显式设置>'\n",
    )
    # 不应抛 AssertionError
    assert_no_personal_path_literals(fixture)

  def test_helper_detects_luozheng_literal(self) -> None:
    """故意写入 LUO_Zheng 字面量，helper 必须报警。"""
    fixture = self._make_fixture(
      "polluted_luozheng.py",
      "DEFAULT_PATH = '/mnt/data0/LUO_Zheng/nnUNet_raw'\n",
    )
    with self.assertRaises(AssertionError) as ctx:
      assert_no_personal_path_literals(fixture)
    self.assertIn("LUO_Zheng", str(ctx.exception))

  def test_helper_detects_lu0zheng_typo(self) -> None:
    """故意写入 LU0_Zheng 拼写 typo 变体，helper 必须报警。"""
    fixture = self._make_fixture(
      "polluted_lu0zheng.py",
      "DEFAULT_PATH = '/mnt/data0/LU0_Zheng/nnUNet_raw'\n",
    )
    with self.assertRaises(AssertionError) as ctx:
      assert_no_personal_path_literals(fixture)
    self.assertIn("LU0_Zheng", str(ctx.exception))

  def test_helper_uses_mavis_trash_on_cleanup(self) -> None:
    """清理钩子能识别 mavis-trash 不可用并退回到 rmtree，确保测试幂等。"""
    fixture = self._make_fixture("cleanup_probe.py", "# probe\n")
    self.assertTrue(fixture.exists())
    # tearDown 会调 mavis-trash（或退回 rmtree）；本测试只验证 fixture 创建成功。
    # tearDown 在 unittest 结束时跑；如果文件还在就 fail。
    self.addCleanup(self._assert_gone, fixture)

  def _assert_gone(self, fixture: Path) -> None:
    self.assertFalse(
      fixture.exists(),
      f"tearDown must have removed fixture {fixture} (via mavis-trash or rmtree fallback)"
    )


if __name__ == "__main__":
  unittest.main(verbosity=2)
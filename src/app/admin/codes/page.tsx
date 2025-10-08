"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { App as AntdApp, Table, Space, Select, Segmented, Button, Grid, List, Tag, Typography } from "antd";
import { api } from "@/lib/api";
import { ensureAuthedOrRedirect } from "@/lib/auth";

type CodeRow = {
  id: number;
  code: string;
  credits_amount: number;
  is_used: boolean;
  used_at?: string | null;
  agent_id?: number | null;
  used_by_user_id?: number | null;
  agent_user_name?: string | null;
  used_by_user_name?: string | null;
  created_at: string;
};

export default function AdminCodesPage() {
  const { message, modal } = AntdApp.useApp();
  const [rows, setRows] = useState<CodeRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [agentId, setAgentId] = useState<number | undefined>(undefined);
  const [isUsed, setIsUsed] = useState<string | number>("all");
  const screens = Grid.useBreakpoint();
  const isDesktop = !!screens.md;

  // long-press delete (mobile): press 600ms to trigger delete for unused codes
  const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startLongPress = (r: CodeRow) => () => {
    if (r.is_used) return; // only for unused
    clearLongPress();
    pressTimerRef.current = setTimeout(() => {
      modal.confirm({
        title: `删除未使用卡密 #${r.id}`,
        onOk: async () => {
          try {
            await api.delete(`/admin/activation-codes/${r.id}`);
            message.success("已删除");
            fetchList();
          } catch (e: unknown) {
            const error = e as { response?: { data?: { detail?: string } } };
            message.error(error?.response?.data?.detail ?? "删除失败");
          }
        },
      });
    }, 600);
  };
  const clearLongPress = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  useEffect(() => {
    ensureAuthedOrRedirect();
  }, []);

  const fetchList = useCallback(async () => {
    try {
      const params: Record<string, unknown> = { page, page_size: pageSize };
      if (agentId !== undefined) params.agent_id = agentId;
      if (isUsed !== "all") params.is_used = isUsed === "used";
      const { data } = await api.get("/admin/activation-codes", { params });
      setRows(data.items);
      setTotal(data.total);
    } catch (e: unknown) {
      const error = e as { response?: { data?: { detail?: string } } };
      message.error(error?.response?.data?.detail ?? "加载失败");
    }
  }, [page, pageSize, agentId, isUsed, message]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const columns = [
    { title: "ID", dataIndex: "id", width: 80 },
    { title: "卡号", dataIndex: "code" },
    { title: "次数", dataIndex: "credits_amount", width: 100 },
    { title: "状态", dataIndex: "is_used", width: 100, render: (v: boolean) => (v ? "已使用" : "未使用") },
    { title: "所属代理", dataIndex: "agent_user_name" },
    { title: "使用人", dataIndex: "used_by_user_name" },
    { title: "使用时间", dataIndex: "used_at", width: 180, render: (v: string) => (v ? new Date(v).toLocaleString() : "-") },
    {
      title: "操作",
      key: "action",
      width: 140,
      render: (_: unknown, r: CodeRow) => (
        <Space>
          {!r.is_used && (
            <Button
              size="small"
              danger
              onClick={() => {
                modal.confirm({
                  title: `删除未使用卡密 #${r.id}`,
                  onOk: async () => {
                    try {
                      await api.delete(`/admin/activation-codes/${r.id}`);
                      message.success("已删除");
                      fetchList();
                    } catch (e: unknown) {
                      const error = e as { response?: { data?: { detail?: string } } };
                      message.error(error?.response?.data?.detail ?? "删除失败");
                    }
                  },
                });
              }}
            >
              删除
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 16 }}>
      <Space style={{ marginBottom: 12 }}>
        <Select
          placeholder="按代理筛选（输入代理ID）"
          style={{ width: 240 }}
          value={agentId}
          onChange={(v) => setAgentId(v)}
          allowClear
          options={[]}
          showSearch
          onSearch={(v) => {
            const num = Number(v);
            if (!Number.isNaN(num)) setAgentId(num);
          }}
          filterOption={false}
        />
        <Segmented
          value={isUsed}
          onChange={(v) => setIsUsed(v as "unused" | "used" | "all")}
          options={[
            { label: "全部", value: "all" },
            { label: "未使用", value: "unused" },
            { label: "已使用", value: "used" },
          ]}
        />
      </Space>
      {isDesktop ? (
        <Table
          rowKey="id"
          dataSource={rows}
          columns={columns}
          pagination={{
            total,
            current: page,
            pageSize,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
            showSizeChanger: true,
          }}
          scroll={{ x: 900 }}
        />
      ) : (
        <List
          dataSource={rows}
          renderItem={(r) => (
            <List.Item
              onMouseDown={startLongPress(r)}
              onMouseUp={clearLongPress}
              onMouseLeave={clearLongPress}
              onTouchStart={startLongPress(r)}
              onTouchEnd={clearLongPress}
            >
              <Space direction="vertical" style={{ width: "100%" }} size={6}>
                <Space align="center" style={{ width: "100%", justifyContent: "space-between" }}>
                  <Typography.Text strong>{r.code}</Typography.Text>
                  <Tag color={r.is_used ? "red" : "green"} style={{ borderRadius: 9999 }}>
                    {r.is_used ? "已使用" : "未使用"}
                  </Tag>
                </Space>
                <Space size={8} wrap>
                  <Tag color="blue" style={{ borderRadius: 9999 }}>{r.credits_amount} 次</Tag>
                  {r.agent_user_name && (
                    <Tag style={{ borderRadius: 9999 }} color="default">{r.agent_user_name}</Tag>
                  )}
                  {r.used_by_user_name && (
                    <Tag style={{ borderRadius: 9999 }} color="gold">{r.used_by_user_name}</Tag>
                  )}
                  <Typography.Text type="secondary">
                    {r.used_at ? `使用：${new Date(r.used_at).toLocaleString()}` : `创建：${new Date(r.created_at).toLocaleString()}`}
                  </Typography.Text>
                </Space>
                {!r.is_used && (
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    长按条目可删除未使用卡密
                  </Typography.Text>
                )}
              </Space>
            </List.Item>
          )}
        />
      )}
    </div>
  );
}

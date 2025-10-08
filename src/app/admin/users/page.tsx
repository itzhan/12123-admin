"use client";
import { useEffect, useState, useCallback } from "react";
import {
  App as AntdApp,
  Table,
  Space,
  Input,
  InputNumber,
  Button,
  Modal,
  Form,
  Grid,
  List,
  Tag,
  Typography,
} from "antd";
import { api } from "@/lib/api";
import { ensureAuthedOrRedirect } from "@/lib/auth";

type UserRow = {
  id: number;
  name?: string;
  openid: string;
  available_credits: number;
  inviter_user_id?: number | null;
  last_login_at?: string | null;
  created_at: string;
  updated_at: string;
};

export default function AdminUsersPage() {
  const { message } = AntdApp.useApp();
  const [rows, setRows] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [current, setCurrent] = useState<UserRow | null>(null);
  const [form] = Form.useForm();
  const screens = Grid.useBreakpoint();
  const isDesktop = !!screens.md;

  useEffect(() => {
    ensureAuthedOrRedirect();
  }, []);

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/admin/users", {
        params: { keyword: keyword || undefined, page, page_size: pageSize },
      });
      setRows(data.items);
      setTotal(data.total);
    } catch (e: unknown) {
      const error = e as { response?: { data?: { detail?: string } } };
      message.error(error?.response?.data?.detail ?? "加载失败");
    } finally {
      setLoading(false);
    }
  }, [keyword, page, pageSize, message]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const onSearch = () => {
    setPage(1);
    fetchList();
  };

  const columns = [
    { title: "用户ID", dataIndex: "id", width: 80 },
    { title: "昵称", dataIndex: "name", width: 160, ellipsis: true },
    { title: "openid", dataIndex: "openid" },
    { title: "可用次数", dataIndex: "available_credits", width: 120 },
    {
      title: "操作",
      fixed: "right" as const,
      width: 200,
      render: (_: unknown, record: UserRow) => (
        <Space>
          <Button
            size="small"
            onClick={() => {
              setCurrent(record);
              form.setFieldsValue({ available_credits: record.available_credits });
              setEditOpen(true);
            }}
          >
            编辑
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 16 }}>
      <Space style={{ marginBottom: 12 }}>
        <Input.Search
          placeholder="按昵称/openid"
          allowClear
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={onSearch}
        />
      </Space>
      {isDesktop ? (
        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          columns={columns}
          scroll={{ x: 900 }}
          tableLayout="fixed"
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
        />
      ) : (
        <List
          loading={loading}
          dataSource={rows}
          renderItem={(it) => (
            <List.Item
              onClick={() => {
                setCurrent(it);
                form.setFieldsValue({ available_credits: it.available_credits });
                setEditOpen(true);
              }}
            >
              <Space direction="vertical" style={{ width: "100%" }} size={6}>
                <Typography.Text strong ellipsis style={{ maxWidth: 200 }}>{it.name || "(未命名)"}</Typography.Text>
                <Space size={8} wrap>
                  <Tag color="blue" style={{ borderRadius: 9999 }}>可用 {it.available_credits}</Tag>
                  <Tag style={{ borderRadius: 9999 }} color="default">用户#{it.id}</Tag>
                </Space>
                <Typography.Text type="secondary" style={{ wordBreak: "break-all" }}>{it.openid}</Typography.Text>
              </Space>
            </List.Item>
          )}
        />
      )}

      <Modal
        title={`编辑用户 #${current?.id}`}
        open={editOpen}
        onCancel={() => setEditOpen(false)}
        onOk={async () => {
          try {
            const v = await form.validateFields();
            await api.patch(`/admin/users/${current?.id}`, v);
            setEditOpen(false);
            message.success("保存成功");
            fetchList();
          } catch (e: unknown) {
            if (e && typeof e === 'object' && 'errorFields' in e) return;
            const error = e as { response?: { data?: { detail?: string } } };
            message.error(error?.response?.data?.detail ?? "保存失败");
          }
        }}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="available_credits" label="可用次数" rules={[{ required: true, message: "请输入可用次数" }]}>
            <InputNumber min={0} precision={0} style={{ width: "100%" }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

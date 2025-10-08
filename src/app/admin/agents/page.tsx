"use client";
import { useEffect, useState, useCallback } from "react";
import {
  App as AntdApp,
  Table,
  Space,
  Button,
  Input,
  Modal,
  Form,
  InputNumber,
  Input as AntInput,
  Tooltip,
  Typography,
  List,
  Tag,
  Grid,
} from "antd";
import { api } from "@/lib/api";
import { ensureAuthedOrRedirect } from "@/lib/auth";

type AgentRow = {
  id: number;
  user_id: number;
  user_name?: string;
  remaining_credits: number;
  used_codes: number;
  unused_codes: number;
  total_codes: number;
  created_at: string;
  updated_at: string;
};

export default function AdminAgentsPage() {
  const { message } = AntdApp.useApp();
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<AgentRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState("");
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantAgent, setGrantAgent] = useState<AgentRow | null>(null);
  const [form] = Form.useForm();
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginForm] = Form.useForm();
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm] = Form.useForm();
  const screens = Grid.useBreakpoint();
  const isDesktop = !!screens.md;

  useEffect(() => {
    ensureAuthedOrRedirect();
  }, []);

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/admin/agents", {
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
    { title: "代理ID", dataIndex: "id", width: 80 },
    { title: "用户ID", dataIndex: "user_id", width: 100 },
    {
      title: "昵称",
      dataIndex: "user_name",
      width: 180,
      ellipsis: { showTitle: false },
      render: (text: string) => (
        <Tooltip title={text || "-"}>
          <Typography.Text ellipsis style={{ maxWidth: 160 }}>{text || "-"}</Typography.Text>
        </Tooltip>
      ),
    },
    { title: "剩余次数", dataIndex: "remaining_credits", width: 110 },
    { title: "未使用码", dataIndex: "unused_codes", width: 110 },
    { title: "已使用码", dataIndex: "used_codes", width: 110 },
    { title: "总计", dataIndex: "total_codes", width: 100 },
    {
      title: "操作",
      key: "action",
      fixed: "right" as const,
      width: 320,
      render: (_: unknown, record: AgentRow) => (
        <Space>
          <Button
            size="small"
            onClick={() => {
              setGrantAgent(record);
              setGrantOpen(true);
              form.resetFields();
            }}
          >
            分配次数
          </Button>
          <Button size="small" onClick={() => { setGrantAgent(record); setLoginOpen(true); loginForm.resetFields(); }}>编辑登录</Button>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 16 }}>
      <Space style={{ marginBottom: 12 }}>
        <Input.Search
          placeholder="按昵称/openid搜索"
          allowClear
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={onSearch}
        />
        <Button type="primary" onClick={() => setCreateOpen(true)}>
          新增代理
        </Button>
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
            <List.Item>
              <Space direction="vertical" style={{ width: "100%" }} size={6}>
                <Space align="center" style={{ width: "100%", justifyContent: "space-between" }}>
                  <Typography.Text strong ellipsis style={{ maxWidth: 180 }}>{it.user_name || "-"}</Typography.Text>
                  <Space size={6}>
                    <Button size="small" onClick={() => { setGrantAgent(it); setGrantOpen(true); form.resetFields(); }}>增加次数</Button>
                    <Button size="small" onClick={() => { setGrantAgent(it); setLoginOpen(true); loginForm.resetFields(); }}>账号编辑</Button>
                  </Space>
                </Space>
                <Space size={8} wrap>
                  <Tag color="geekblue" style={{ borderRadius: 9999 }}>余 {it.remaining_credits}</Tag>
                  <Tag color="green" style={{ borderRadius: 9999 }}>未 {it.unused_codes}</Tag>
                  <Tag color="red" style={{ borderRadius: 9999 }}>已 {it.used_codes}</Tag>
                  <Tag style={{ borderRadius: 9999 }}>总 {it.total_codes}</Tag>
                  <Tag style={{ borderRadius: 9999 }} color="default">代理#{it.id}</Tag>
                </Space>
              </Space>
            </List.Item>
          )}
        />
      )}

      <Modal
        title={`分配次数：代理 #${grantAgent?.id}`}
        open={grantOpen}
        onCancel={() => setGrantOpen(false)}
        onOk={async () => {
          try {
            const v = await form.validateFields();
            await api.post(`/admin/agents/${grantAgent?.id}/grant-credits`, v);
            setGrantOpen(false);
            message.success("分配成功");
            fetchList();
          } catch (e: unknown) {
            if (e && typeof e === 'object' && 'errorFields' in e) return; // 校验错误
            const error = e as { response?: { data?: { detail?: string } } };
            message.error(error?.response?.data?.detail ?? "分配失败");
          }
        }}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="amount" label="增加次数" rules={[{ required: true, message: "请输入增加次数" }]}>
            <InputNumber min={1} precision={0} style={{ width: "100%" }} />
          </Form.Item>
          {isDesktop && (
            <Form.Item name="reason" label="备注">
              <Input.TextArea rows={3} maxLength={200} showCount />
            </Form.Item>
          )}
        </Form>
      </Modal>

      <Modal
        title={`编辑登录凭据：代理 #${grantAgent?.id ?? ""}`}
        open={loginOpen}
        onCancel={() => setLoginOpen(false)}
        onOk={async () => {
          try {
            const v = await loginForm.validateFields();
            await api.patch(`/admin/agents/${grantAgent?.id}`, v);
            setLoginOpen(false);
            message.success("已保存");
            fetchList();
          } catch (e: unknown) {
            if (e && typeof e === 'object' && 'errorFields' in e) return;
            const error = e as { response?: { data?: { detail?: string } } };
            message.error(error?.response?.data?.detail ?? "保存失败");
          }
        }}
      >
        <Form form={loginForm} layout="vertical">
          <Form.Item name="login_username" label="登录名">
            <AntInput placeholder="可为空（清空表示关闭后台登录）" />
          </Form.Item>
          <Form.Item name="login_password" label="密码">
            <AntInput.Password placeholder="可为空（清空表示不修改/或清空密码）" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="新增代理"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={async () => {
          try {
            const v = await createForm.validateFields();
            await api.post("/admin/agents", v);
            setCreateOpen(false);
            message.success("创建成功");
            fetchList();
          } catch (e: unknown) {
            if (e && typeof e === 'object' && 'errorFields' in e) return;
            const error = e as { response?: { data?: { detail?: string } } };
            message.error(error?.response?.data?.detail ?? "创建失败");
          }
        }}
      >
        <Form form={createForm} layout="vertical">
          <Form.Item name="user_id" label="用户ID" rules={[{ required: true, message: "请输入用户ID" }]}>
            <InputNumber min={1} precision={0} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="login_username" label="登录名">
            <AntInput placeholder="可选，创建时设置后台登录名" />
          </Form.Item>
          <Form.Item name="login_password" label="密码">
            <AntInput.Password placeholder="可选，创建时设置后台密码（明文）" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

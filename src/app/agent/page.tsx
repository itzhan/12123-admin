"use client";
import { useEffect, useState, useCallback, useMemo } from "react";
import {
  App as AntdApp,
  Card,
  Col,
  Row,
  Statistic,
  Space,
  Tabs,
  Button,
  Modal,
  Form,
  InputNumber,
  List,
  Tag,
  Input,
  Select,
} from "antd";
import { api } from "@/lib/api";
import { ensureAuthedOrRedirect } from "@/lib/auth";
import { exportUnusedCardsAsExcel } from "@/lib/export";


type Dashboard = {
  remaining_credits: number;
  total_generated_codes: number;
  used_codes: number;
  unused_codes: number;
  used_codes_this_month: number;
  total_sales_count: number;
};

type AgentCode = {
  id: number;
  code: string;
  is_used: boolean;
  credits_amount: number;
  created_at: string;
  updated_at: string;
  used_at?: string | null;
  used_by_user_name?: string | null;
};

export default function AgentPage() {
  const { message } = AntdApp.useApp();
  const [dash, setDash] = useState<Dashboard | null>(null);
  const [codes, setCodes] = useState<AgentCode[]>([]);
  const [loading, setLoading] = useState(false);
  const [genOpen, setGenOpen] = useState(false);
  const [form] = Form.useForm();
  const [exportOpen, setExportOpen] = useState(false);
  const [exportCredits, setExportCredits] = useState<number | undefined>(undefined);
  const [searchCode, setSearchCode] = useState("");

  useEffect(() => {
    ensureAuthedOrRedirect();
  }, []);

  const fetchDash = useCallback(async () => {
    try {
      const { data } = await api.get("/agents/dashboard");
      setDash(data);
    } catch (e: unknown) {
      const error = e as { response?: { data?: { detail?: string } } };
      message.error(error?.response?.data?.detail ?? "加载失败");
    }
  }, [message]);

  const fetchCodes = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/agents/activation-codes");
      setCodes(data);
    } catch (e: unknown) {
      const error = e as { response?: { data?: { detail?: string } } };
      message.error(error?.response?.data?.detail ?? "加载失败");
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    fetchDash();
    fetchCodes();
  }, [fetchDash, fetchCodes]);

  const unusedCodes = useMemo(() => codes.filter((c) => !c.is_used), [codes]);
  const usedCodes = useMemo(() => codes.filter((c) => c.is_used), [codes]);
  const usedCodesFiltered = useMemo(() => {
    const q = searchCode.trim();
    if (!q) return usedCodes;
    return usedCodes.filter((c) => c.code.includes(q));
  }, [usedCodes, searchCode]);

  
  return (
    <div style={{ padding: 12 }}>
      <Row gutter={[12, 12]}>
        <Col xs={12} md={6}>
          <Card>
            <Statistic title="代理剩余次数" value={dash?.remaining_credits ?? 0} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic title="未使用激活码" value={dash?.unused_codes ?? 0} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic title="本月销售" value={dash?.used_codes_this_month ?? 0} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic title="累计销售" value={dash?.total_sales_count ?? 0} />
          </Card>
        </Col>
      </Row>

      <Tabs
        style={{ marginTop: 12 }}
        items={[
          {
            key: "cards",
            label: "卡密管理",
            children: (
              <Space direction="vertical" style={{ width: "100%" }} size={12}>
                <Space>
                  <Button onClick={() => setGenOpen(true)} type="primary">
                    生成卡密
                  </Button>
                  <Button onClick={() => setExportOpen(true)}>导出未使用</Button>
                </Space>
                {/* 统一卡片式列表 */}
                <List
                  loading={loading}
                  style={{ maxHeight: 480, overflowY: "auto" }}
                  dataSource={codes}
                  renderItem={(it) => (
                    <List.Item>
                      <Space direction="vertical" style={{ width: "100%" }} size={4}>
                        <Space align="center" style={{ display: "flex", justifyContent: "space-between" }}>
                          <span style={{ fontWeight: 600 }}>{it.code}</span>
                          <Tag color={it.is_used ? "red" : "green"} style={{ borderRadius: 9999 }}>
                            {it.is_used ? "已使用" : "未使用"}
                          </Tag>
                        </Space>
                        <Space size={12} wrap>
                          <Tag style={{ borderRadius: 9999 }} color="blue">{it.credits_amount} 次</Tag>
                          {it.used_by_user_name && (
                            <Tag style={{ borderRadius: 9999 }} color="gold">{it.used_by_user_name}</Tag>
                          )}
                          <span style={{ color: "#999" }}>生成：{new Date(it.created_at).toLocaleString()}</span>
                        </Space>
                      </Space>
                    </List.Item>
                  )}
                />
              </Space>
            ),
          },
          {
            key: "used",
            label: "激活查询",
            children: (
              <Space direction="vertical" style={{ width: "100%" }} size={12}>
                <Input.Search
                  placeholder="输入激活码查询"
                  allowClear
                  onSearch={(v) => setSearchCode(v)}
                />
                <List
                  loading={loading}
                  style={{ maxHeight: 480, overflowY: "auto" }}
                  dataSource={usedCodesFiltered}
                  renderItem={(it) => (
                    <List.Item>
                      <Space direction="vertical" style={{ width: "100%" }} size={4}>
                        <Space align="center" style={{ display: "flex", justifyContent: "space-between" }}>
                          <span style={{ fontWeight: 600 }}>{it.code}</span>
                          <Tag color="red" style={{ borderRadius: 9999 }}>已使用</Tag>
                        </Space>
                        <Space size={12} wrap>
                          <Tag style={{ borderRadius: 9999 }} color="blue">{it.credits_amount} 次</Tag>
                          {it.used_by_user_name && (
                            <Tag style={{ borderRadius: 9999 }} color="gold">{it.used_by_user_name}</Tag>
                          )}
                          <span style={{ color: "#999" }}>使用：{new Date(it.used_at || it.updated_at).toLocaleString()}</span>
                        </Space>
                      </Space>
                    </List.Item>
                  )}
                />
              </Space>
            ),
          },
        ]}
      />

      <Modal
        title="批量生成卡密"
        open={genOpen}
        onCancel={() => setGenOpen(false)}
        onOk={async () => {
          try {
            const v = await form.validateFields();
            await api.post("/agents/activation-codes/generate", v);
            setGenOpen(false);
            message.success("生成成功");
            fetchDash();
            fetchCodes();
          } catch (e: unknown) {
            if (e && typeof e === 'object' && 'errorFields' in e) return;
            const error = e as { response?: { data?: { detail?: string } } };
            message.error(error?.response?.data?.detail ?? "生成失败");
          }
        }}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="credits_amount" label="每张次数" rules={[{ required: true, message: "请输入次数" }]}>
            <InputNumber min={1} precision={0} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="batch_count" label="生成数量" initialValue={1} rules={[{ required: true, message: "请输入数量" }]}>
            <InputNumber min={1} max={100} precision={0} style={{ width: "100%" }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 导出未使用 - 选择次数 */}
      <Modal
        title="导出未使用卡密"
        open={exportOpen}
        onCancel={() => setExportOpen(false)}
        onOk={() => {
          exportUnusedCardsAsExcel(codes, exportCredits);
          setExportOpen(false);
        }}
      >
        <Space direction="vertical" style={{ width: "100%" }}>
          <Select
            style={{ width: "100%" }}
            placeholder="选择要导出的次数"
            allowClear
            value={exportCredits}
            onChange={(v) => setExportCredits(v)}
            options={[...new Set(unusedCodes.map((c) => c.credits_amount))]
              .filter((v) => typeof v === "number")
              .map((v) => ({ label: `${v} 次`, value: v as number }))}
          />
          <span style={{ color: "#999" }}>仅导出未使用，且次数等于所选项的卡密。</span>
        </Space>
      </Modal>
    </div>
  );
}

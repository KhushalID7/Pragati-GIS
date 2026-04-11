import re

with open(r'E:\CODES\Pragati GIS\instructions\13_DATABASE_SCHEMA_V3.md', 'r', encoding='utf-8') as f:
    content = f.read()
    
sql_blocks = re.findall(r'```sql(.*?)```', content, re.DOTALL)

with open(r'E:\CODES\Pragati GIS\src\backend\db_init_v3.sql', 'w', encoding='utf-8') as out:
    out.write('-- Pragati GIS DB schema extension V3.0\n\n')
    for block in sql_blocks:
        out.write(block.strip() + '\n\n')

<?php


namespace App\Http\Controllers\Variables;

use App\Models\WarningType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class WarningTypeController {
	public function index()
	{
		if (request()->ajax()) {
            $warning_types = WarningType::with('employee_type')->get();

			return datatables()->of($warning_types)
				->setRowId(function ($warning_type)
				{
					return $warning_type->id;
				})
				->addColumn('action', function ($data)
				{
					if (auth()->user()->can('access-variable_type'))
					{
						$button = '<button type="button" name="edit" id="' . $data->id . '" class="warning_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
						$button .= '&nbsp;&nbsp;';
						// $button .= '<button type="button" name="delete" id="' . $data->id . '" class="warning_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';

						return $button;
					} else
					{
						return '';
					}
				})
				->rawColumns(['action'])
				->make(true);
		}

	}

	public function store(Request $request)
	{
		$logged_user = auth()->user();

		if ($logged_user->can('access-variable_type'))
		{
			$validator = Validator::make($request->only('warning_title','employee_type_id'),
				[
					'warning_title' => 'required|unique:warnings_type',
                    // 'employee_type_id' => 'required',
				]
			);


			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [];

			$data['warning_title'] = $request->get('warning_title');

            // $data['employee_type_id'] = $request->get('employee_type_id');
			WarningType::create($data);

			return response()->json(['success' => __('Data Added successfully.')]);
		}

		return abort('403', __('You are not authorized'));

	}



	/**
	 * Show the form for editing the specified resource.
	 *
	 * @param int $id
	 * @return \Illuminate\Http\Response
	 */
	public function edit($id)
	{
		if(request()->ajax())
		{
			$data = WarningType::findOrFail($id);

			return response()->json(['data' => $data]);
		}
	}

	/**
	 * Update the specified resource in storage.
	 *
	 * @param \Illuminate\Http\Request $request
	 * @param int $id
	 * @return \Illuminate\Http\Response
	 */
	public function update(Request $request)
	{
		$logged_user = auth()->user();

		if ($logged_user->can('access-variable_type'))
		{
			$id = $request->hidden_warning_id;

			$validator = Validator::make($request->only('warning_title_edit','employee_type_edit'),
				[
					'warning_title_edit' => 'required|unique:warnings_type,warning_title,'.$id,
                    // 'employee_type_edit' => 'required',
				]
			);


			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [];

			$data['warning_title'] = $request->get('warning_title_edit');

            // $data['employee_type_id'] = $request->get('employee_type_edit');


			WarningType::whereId($id)->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);
		} else
		{

			return abort('403', __('You are not authorized'));
		}
	}

	/**
	 * Remove the specified resource from storage.
	 *
	 * @param int $id
	 * @return \Illuminate\Http\Response
	 */
	public function destroy($id)
	{
		if(!env('USER_VERIFIED'))
		{
			return response()->json(['error' => 'This feature is disabled for demo!']);
		}
		$logged_user = auth()->user();

		if ($logged_user->can('access-variable_type'))
		{
			WarningType::whereId($id)->delete();
			return response()->json(['success' => __('Data is successfully deleted')]);
		}
		return abort('403',__('You are not authorized'));
	}
}

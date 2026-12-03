<?php

namespace App\Http\Controllers\Variables ;
use App\Http\Controllers\Controller;
use App\Models\HouseType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class HouseTypeController extends Controller
{
	public function index()
	{
		if (request()->ajax())
		{
			return datatables()->of(HouseType::with('employee_type')->get())
				->setRowId(function ($house_type)
				{
					return $house_type->id;
				})
				->addColumn('action', function ($data)
				{
					if (auth()->user()->can('access-variable_type'))
					{
						$button = '<button type="button" name="edit" id="' . $data->id . '" class="house_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
						$button .= '&nbsp;&nbsp;';
						// $button .= '<button type="button" name="delete" id="' . $data->id . '" class="house_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';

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
// 		dd($request->all());
		$logged_user = auth()->user();

		if ($logged_user->can('access-variable_type'))
		{
			$validator = Validator::make($request->only('house_type','house_cost','water_charge','accomodation_charge'),
				[
					'house_type' => 'required|unique:house_types',
                    'house_cost' =>'required|numeric',
                    'water_charge' =>'required|numeric',
                    'accomodation_charge' =>'required|numeric',
                    // 'employee_type_id' =>'required|string'
				]

			);


			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [];
			$data['house_type'] = $request->get('house_type');
			$data['house_cost'] = $request->get('house_cost');
			$data['water_charge'] = $request->get('water_charge');
			$data['accomodation_charge'] = $request->get('accomodation_charge');
            // $data['employee_type_id'] = $request->get('employee_type_id');
            // dd($data);
			HouseType::create($data);

			return response()->json(['success' => __('Data Added successfully.')]);
		}

		return abort('403', __('You are not authorized'));

	}


	/**
	 * Display the specified resource.
	 *
	 * @param int $id
	 * @return \Illuminate\Http\Response
	 */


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
			$data = HouseType::findOrFail($id);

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
			$id = $request->get('hidden_house_id');

			$validator = Validator::make($request->only('house_type_edit','house_cost_edit','water_charge_edit','accomodation_charge_edit'),
				[
					'house_type_edit' => 'required|unique:house_types,house_type,'.$id,
                    'house_cost_edit' =>'required|numeric',
                    'water_charge_edit' =>'required|numeric',
                    'accomodation_charge_edit' =>'required|numeric',
                    // 'employee_type_edit' =>'required|string'
				]

			);


			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [];

			$data['house_type'] = $request->get('house_type_edit');
			$data['house_cost'] = $request->get('house_cost_edit');
			$data['water_charge'] = $request->get('water_charge_edit');
			$data['accomodation_charge'] = $request->get('accomodation_charge_edit');
            // $data['employee_type_id'] = $request->get('employee_type_edit');

			HouseType::whereId($id)->update($data);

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
			HouseType::whereId($id)->delete();
			return response()->json(['success' => __('Data is successfully deleted')]);
		}
		return abort('403',__('You are not authorized'));
	}
}
